import type { Doc } from "../../model";
import type { ServiceContext } from "../../procedure";

const STALE_QUEUED_THRESHOLD_MS = 30 * 60 * 1000;
const DELIVERY_HEALTH_SCAN_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
const DEFAULT_DELIVERY_HEALTH_SCAN_LIMIT = 5000;
const MAX_DELIVERY_HEALTH_SCAN_LIMIT = 5000;
const DEFAULT_OUTSTANDING_DELIVERY_SCAN_LIMIT = 1000;
const MAX_OUTSTANDING_DELIVERY_SCAN_LIMIT = 5000;
const OUTSTANDING_DELIVERY_STATUSES = ["pending", "queued", "failed"] as const;

export type DeliveryHealthArgs = {
	filter?:
		| "all"
		| "failed"
		| "retrying"
		| "stale_queued"
		| "queued"
		| "pending";
	limit?: number;
	scanLimit?: number;
	outstandingScanLimit?: number;
};

export async function readDeliveryHealth(
	ctx: ServiceContext,
	args: DeliveryHealthArgs,
) {
	const now = Date.now();
	const scanWindowStartedAt = now - DELIVERY_HEALTH_SCAN_WINDOW_MS;
	const scanLimit = clampInteger(
		args.scanLimit ?? DEFAULT_DELIVERY_HEALTH_SCAN_LIMIT,
		1,
		MAX_DELIVERY_HEALTH_SCAN_LIMIT,
	);
	const outstandingScanLimit = clampInteger(
		args.outstandingScanLimit ?? DEFAULT_OUTSTANDING_DELIVERY_SCAN_LIMIT,
		1,
		MAX_OUTSTANDING_DELIVERY_SCAN_LIMIT,
	);
	const scannedAlerts = await ctx.data
		.select("alerts")
		.orderBy(["createdAt", "_creationTime", "_id"])
		.where("createdAt", ">=", scanWindowStartedAt)
		.direction("desc")
		.limit(scanLimit + 1);
	const recentAlerts = scannedAlerts.slice(0, scanLimit);
	const outstandingScan = await scanOutstandingDeliveryAlerts(
		ctx,
		outstandingScanLimit,
	);
	const alerts = mergeUniqueAlerts([
		recentAlerts,
		...OUTSTANDING_DELIVERY_STATUSES.map(
			(status) => outstandingScan.alertsByStatus[status],
		),
	]);
	const counts = countDeliveryHealthAlerts(alerts, now);
	const filter = args.filter ?? "all";
	const limit = Math.min(Math.max(args.limit ?? 50, 1), 200);
	const filteredAlerts = alerts
		.filter((alert) => matchesDeliveryHealthFilter(alert, filter, now))
		.sort((a, b) => deliverySortTime(b) - deliverySortTime(a))
		.slice(0, limit);
	const alertRows = await Promise.all(
		filteredAlerts.map((alert) => buildDeliveryRow(ctx, alert, now)),
	);
	return {
		generatedAt: now,
		staleQueuedThresholdMs: STALE_QUEUED_THRESHOLD_MS,
		scanWindowMs: DELIVERY_HEALTH_SCAN_WINDOW_MS,
		scanWindowStartedAt,
		scanLimit,
		scannedAlertCount: alerts.length,
		recentScannedAlertCount: recentAlerts.length,
		isScanCapped:
			scannedAlerts.length > scanLimit ||
			outstandingScan.cappedStatuses.length > 0,
		isRecentScanCapped: scannedAlerts.length > scanLimit,
		outstandingScanLimit,
		outstandingScannedCounts: outstandingScan.scannedCounts,
		outstandingCappedStatuses: outstandingScan.cappedStatuses,
		counts,
		alerts: alertRows,
	};
}
async function buildDeliveryRow(
	ctx: ServiceContext,
	alert: AlertDoc,
	now: number,
) {
	const [user, meeting, subscription] = await Promise.all([
		ctx.data.find(alert.userId),
		ctx.data.find(alert.meetingId),
		ctx.data.find(alert.subscriptionId),
	]);
	const municipalityId = meeting?.municipalityId ?? alert.municipalityId;
	const municipality = municipalityId
		? await ctx.data.find(municipalityId)
		: null;
	const staleQueued = isStaleQueued(alert, now);
	const exhausted = isExhausted(alert);
	const retrying = isRetrying(alert);
	return {
		_id: alert._id,
		status: alert.status,
		createdAt: alert.createdAt,
		scheduledFor: alert.scheduledFor,
		sentAt: alert.sentAt,
		deliveryError: alert.deliveryError,
		deliveryKey: alert.deliveryKey,
		deliveryAttemptCount: alert.deliveryAttemptCount ?? 0,
		lastDeliveryAttemptAt: alert.lastDeliveryAttemptAt,
		nextDeliveryAttemptAt: alert.nextDeliveryAttemptAt,
		deliveryFailureKind: alert.deliveryFailureKind,
		providerMessageId: alert.providerMessageId,
		isStaleQueued: staleQueued,
		isRetrying: retrying,
		isExhausted: exhausted,
		userEmail: user?.email ?? "Unknown user",
		userName: user?.name,
		meetingTitle: meeting?.title ?? "Unknown meeting",
		meetingDate: meeting?.meetingDate,
		municipalityName: municipality?.name ?? "Unknown municipality",
		municipalityState: municipality?.state ?? "",
		alertFrequency: subscription?.alertFrequency ?? null,
		alertKind: alert.kind ?? "summary",
	};
}
type AlertDoc = Doc<"alerts">;
type OutstandingDeliveryStatus = (typeof OUTSTANDING_DELIVERY_STATUSES)[number];
async function scanOutstandingDeliveryAlerts(
	ctx: ServiceContext,
	limit: number,
): Promise<{
	alertsByStatus: Record<OutstandingDeliveryStatus, AlertDoc[]>;
	scannedCounts: Record<OutstandingDeliveryStatus, number>;
	cappedStatuses: OutstandingDeliveryStatus[];
}> {
	const alertsByStatus = {
		pending: [] as AlertDoc[],
		queued: [] as AlertDoc[],
		failed: [] as AlertDoc[],
	};
	const scannedCounts = {
		pending: 0,
		queued: 0,
		failed: 0,
	};
	const cappedStatuses: OutstandingDeliveryStatus[] = [];
	for (const status of OUTSTANDING_DELIVERY_STATUSES) {
		const scannedAlerts = await ctx.data
			.select("alerts")
			.orderBy(["status", "createdAt", "_creationTime", "_id"])
			.where("status", "=", status)
			.direction("asc")
			.limit(limit + 1);
		const alerts = scannedAlerts.slice(0, limit);
		alertsByStatus[status] = alerts;
		scannedCounts[status] = alerts.length;
		if (scannedAlerts.length > limit) {
			cappedStatuses.push(status);
		}
	}
	return {
		alertsByStatus,
		scannedCounts,
		cappedStatuses,
	};
}
function mergeUniqueAlerts(alertGroups: AlertDoc[][]): AlertDoc[] {
	const alertsById = new Map<string, AlertDoc>();
	for (const alertGroup of alertGroups) {
		for (const alert of alertGroup) {
			alertsById.set(alert._id, alert);
		}
	}
	return Array.from(alertsById.values());
}
function countDeliveryHealthAlerts(alerts: AlertDoc[], now: number) {
	const counts = {
		total: 0,
		pending: 0,
		queued: 0,
		staleQueued: 0,
		sent: 0,
		failed: 0,
		skipped: 0,
		retryable: 0,
		permanent: 0,
		exhausted: 0,
	};
	for (const alert of alerts) {
		counts.total += 1;
		counts[alert.status] += 1;
		if (isStaleQueued(alert, now)) counts.staleQueued += 1;
		if (alert.deliveryFailureKind === "retryable") counts.retryable += 1;
		if (alert.deliveryFailureKind === "permanent") counts.permanent += 1;
		if (isExhausted(alert)) counts.exhausted += 1;
	}
	return counts;
}
function clampInteger(value: number, min: number, max: number): number {
	if (!Number.isFinite(value)) return min;
	return Math.min(Math.max(Math.floor(value), min), max);
}
function isStaleQueued(alert: AlertDoc, now: number): boolean {
	if (alert.status !== "queued") return false;
	const lastAttemptAt = alert.lastDeliveryAttemptAt ?? alert.createdAt;
	return lastAttemptAt < now - STALE_QUEUED_THRESHOLD_MS;
}
function isRetrying(alert: AlertDoc): boolean {
	return (
		alert.status === "pending" && alert.deliveryFailureKind === "retryable"
	);
}
function isExhausted(alert: AlertDoc): boolean {
	return (
		alert.status === "failed" &&
		typeof alert.deliveryError === "string" &&
		alert.deliveryError.includes("Retry attempts exhausted")
	);
}
function matchesDeliveryHealthFilter(
	alert: AlertDoc,
	filter: "all" | "failed" | "retrying" | "stale_queued" | "queued" | "pending",
	now: number,
): boolean {
	if (filter === "all") return true;
	if (filter === "failed") return alert.status === "failed";
	if (filter === "retrying") return isRetrying(alert);
	if (filter === "stale_queued") return isStaleQueued(alert, now);
	if (filter === "queued") return alert.status === "queued";
	return alert.status === "pending";
}
function deliverySortTime(alert: AlertDoc): number {
	return (
		alert.lastDeliveryAttemptAt ??
		alert.nextDeliveryAttemptAt ??
		alert.sentAt ??
		alert.scheduledFor ??
		alert.createdAt
	);
}
