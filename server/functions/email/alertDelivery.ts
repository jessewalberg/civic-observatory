import { internal } from "../../api";
import type { Id } from "../../model";
import type { ServiceContext } from "../../procedure";
import {
	baseEmailParams,
	buildMeetingData,
	deliveryError,
	digestDeliveryKey,
	nextRetryAt,
	shouldRetryDelivery,
	terminalDeliveryError,
} from "./deliveryHelpers";
import type {
	DeliveryReservation,
	DigestAlert,
	DigestResults,
	PendingAlert,
	SendEmailResult,
	UserDigest,
} from "./deliveryTypes";
import {
	dailyDigestTemplate,
	type EmailParams,
	immediateAlertTemplate,
	type MeetingData,
	weeklyDigestTemplate,
} from "./templates";

type DigestParams = EmailParams & {
	weekStats?: { totalMeetings: number; municipalities: number };
};

// ═══════════════════════════════════════════════════════════════
// IMMEDIATE ALERT - deliver one reserved alert
// ═══════════════════════════════════════════════════════════════
async function recordSentUsage(
	ctx: ServiceContext,
	userId: Id<"users">,
): Promise<void> {
	await ctx.call(internal.functions.usage.mutations.recordUsageInternal, {
		userId,
		action: "alert_sent",
		windowType: "month",
	});
}

async function settleImmediateResult(
	ctx: ServiceContext,
	input: {
		alertId: Id<"alerts">;
		userId: Id<"users">;
		deliveryKey: string;
		attemptCount: number;
		result: SendEmailResult;
	},
): Promise<void> {
	const { alertId, userId, deliveryKey, attemptCount, result } = input;
	if (result.success) {
		await ctx.call(internal.functions.alerts.mutations.markSent, {
			alertId,
			deliveryKey,
			providerMessageId: result.id,
		});
		// Track usage
		await recordSentUsage(ctx, userId);
	} else if (shouldRetryDelivery(result, attemptCount)) {
		await ctx.call(internal.functions.alerts.mutations.markRetryableFailure, {
			alertId,
			error: deliveryError(result, "Failed to send email"),
			retryAt: nextRetryAt(),
		});
	} else {
		const error = terminalDeliveryError(
			result,
			"Failed to send email",
			attemptCount,
		);
		await ctx.call(internal.functions.alerts.mutations.markFailed, {
			alertId,
			error,
			failureKind: "permanent",
		});
	}
}

export async function deliverImmediateAlert(
	ctx: ServiceContext,
	alertId: Id<"alerts">,
	alertInfo: PendingAlert,
): Promise<SendEmailResult> {
	const { alert, user, summary } = alertInfo;
	const deliveryKey = `alert/${alert._id}`;
	if (!summary) {
		await ctx.call(internal.functions.alerts.mutations.markFailed, {
			alertId,
			error: "Summary not found",
		});
		return { success: false, error: "Summary not found" };
	}
	// Mark as queued
	const queued = (await ctx.call(
		internal.functions.alerts.mutations.markQueued,
		{
			alertId,
			deliveryKey,
		},
	)) as DeliveryReservation;
	if (!queued.reserved) {
		if (queued.alreadySent) {
			return { success: true, id: queued.providerMessageId };
		}
		return {
			success: false,
			error: "Alert delivery already reserved",
			retryable: true,
		};
	}
	const meetingData = buildMeetingData(alertInfo, {
		includeKeyDecisions: true,
		keyDecisionLimit: 3,
	});
	const emailParams: EmailParams = baseEmailParams(user.name);
	// Generate email
	const { subject, html } = immediateAlertTemplate(meetingData, emailParams);
	// Send email
	const result = await ctx.call(internal.functions.email.actions.sendEmail, {
		to: user.email,
		subject,
		html,
		deliveryKey,
	});
	await settleImmediateResult(ctx, {
		alertId,
		userId: alert.userId,
		deliveryKey,
		attemptCount: queued.attemptCount,
		result,
	});
	return result;
}

// ═══════════════════════════════════════════════════════════════
// DIGESTS - shared flow for daily and weekly emails
// ═══════════════════════════════════════════════════════════════
export interface DigestConfig {
	frequency: "daily" | "weekly";
	failureLabel: string;
	buildMeetings: (alerts: DigestAlert[]) => MeetingData[];
	buildParams: (
		userName: string | undefined,
		meetings: MeetingData[],
	) => DigestParams;
	template: (
		meetings: MeetingData[],
		params: DigestParams,
	) => { subject: string; html: string };
}

async function settleDigestResult(
	ctx: ServiceContext,
	input: {
		digest: UserDigest;
		alertIds: Id<"alerts">[];
		deliveryKey: string;
		attemptCount: number;
		result: SendEmailResult;
		failureLabel: string;
	},
	results: DigestResults,
): Promise<void> {
	const { digest, alertIds, deliveryKey, attemptCount, result } = input;
	const { failureLabel } = input;
	const { user, alerts: userAlerts } = digest;
	if (result.success) {
		await ctx.call(internal.functions.alerts.mutations.markBatchSent, {
			alertIds,
			deliveryKey,
			providerMessageId: result.id,
		});
		// Track usage for each alert in the digest
		for (const { alert } of userAlerts) {
			await recordSentUsage(ctx, alert.userId);
		}
		results.sent++;
	} else if (shouldRetryDelivery(result, attemptCount)) {
		const error = deliveryError(result, failureLabel);
		await ctx.call(
			internal.functions.alerts.mutations.markBatchRetryableFailure,
			{
				alertIds,
				error,
				retryAt: nextRetryAt(),
			},
		);
		results.retrying++;
		results.errors.push(`User ${user.email}: ${error}`);
	} else {
		const error = terminalDeliveryError(result, failureLabel, attemptCount);
		for (const alertId of alertIds) {
			await ctx.call(internal.functions.alerts.mutations.markFailed, {
				alertId,
				error,
				failureKind: "permanent",
			});
		}
		results.failed++;
		results.errors.push(
			`User ${user.email}: ${deliveryError(result, failureLabel)}`,
		);
	}
}

async function deliverUserDigest(
	ctx: ServiceContext,
	digest: UserDigest,
	config: DigestConfig,
	results: DigestResults,
): Promise<void> {
	const { user, alerts: userAlerts } = digest;
	if (userAlerts.length === 0) return;
	const alertIds = userAlerts.map(({ alert }) => alert._id);
	const deliveryKey = digestDeliveryKey(
		config.frequency,
		user._id.toString(),
		alertIds.map((id) => id.toString()),
	);
	// Mark all alerts as queued
	const queued = (await ctx.call(
		internal.functions.alerts.mutations.markBatchQueued,
		{
			alertIds,
			deliveryKey,
		},
	)) as DeliveryReservation;
	if (!queued.reserved) {
		if (queued.alreadySent) {
			results.sent++;
			return;
		}
		results.retrying++;
		results.errors.push(
			`User ${user.email}: ${
				queued.missing
					? "Alert delivery reservation unavailable"
					: "Alert delivery already reserved"
			}`,
		);
		return;
	}
	const meetings = config.buildMeetings(userAlerts);
	const emailParams = config.buildParams(user.name, meetings);
	// Generate digest email
	const { subject, html } = config.template(meetings, emailParams);
	// Send email
	const result = await ctx.call(internal.functions.email.actions.sendEmail, {
		to: user.email,
		subject,
		html,
		deliveryKey,
	});
	await settleDigestResult(
		ctx,
		{
			digest,
			alertIds,
			deliveryKey,
			attemptCount: queued.attemptCount,
			result,
			failureLabel: config.failureLabel,
		},
		results,
	);
}

export async function deliverDigests(
	ctx: ServiceContext,
	userDigests: UserDigest[],
	userId: Id<"users">,
	config: DigestConfig,
	results: DigestResults,
): Promise<DigestResults> {
	for (const digest of userDigests.filter(
		(digest) => digest.user._id === userId,
	)) {
		await deliverUserDigest(ctx, digest, config, results);
	}
	return results;
}

export const dailyDigestConfig: DigestConfig = {
	frequency: "daily",
	failureLabel: "Failed to send digest",
	buildMeetings: (alerts) => alerts.map((alert) => buildMeetingData(alert)),
	buildParams: (userName) => baseEmailParams(userName),
	template: (meetings, params) => dailyDigestTemplate(meetings, params),
};

export const weeklyDigestConfig: DigestConfig = {
	frequency: "weekly",
	failureLabel: "Failed to send weekly digest",
	buildMeetings: (alerts) =>
		alerts.map((alert) =>
			buildMeetingData(alert, { includeKeyDecisions: true }),
		),
	buildParams: (userName, meetings) => {
		// Count unique municipalities
		const uniqueMunicipalities = new Set(
			meetings.map((m) => `${m.municipalityName}, ${m.municipalityState}`),
		);
		return {
			...baseEmailParams(userName),
			weekStats: {
				totalMeetings: meetings.length,
				municipalities: uniqueMunicipalities.size,
			},
		};
	},
	template: (meetings, params) => weeklyDigestTemplate(meetings, params),
};
