import { internal } from "../../api";
import { env } from "../../env";
import type { ServiceContext } from "../../procedure";
import type { MeetingDataSource, SendEmailResult } from "./deliveryTypes";
import type { MeetingData } from "./templates";

export const BASE_URL = env.APP_URL;
const DELIVERY_RETRY_DELAY_MS = 15 * 60 * 1000;
const DELIVERY_RESERVATION_TIMEOUT_MS = 30 * 60 * 1000;
const MAX_DELIVERY_ATTEMPTS = 3;

export function baseEmailParams(userName: string | undefined) {
	return {
		userName,
		unsubscribeUrl: `${BASE_URL}/dashboard/subscriptions`,
		manageSubscriptionsUrl: `${BASE_URL}/dashboard/subscriptions`,
		baseUrl: BASE_URL,
	};
}

export function buildMeetingData(
	{ alert, meeting, municipality, summary }: MeetingDataSource,
	options: {
		includeKeyDecisions?: boolean;
		keyDecisionLimit?: number;
	} = {},
): MeetingData {
	const keyDecisions = options.includeKeyDecisions
		? (summary?.keyDecisions ?? [])
		: [];
	return {
		title: meeting.title,
		meetingType: meeting.meetingType,
		meetingDate: meeting.meetingDate,
		sourceUrl: emailSourceUrl(meeting.sourceUrl, summary?.sourceUrl),
		municipalityName: municipality?.name ?? "Unknown Municipality",
		municipalityState: municipality?.state ?? "",
		executiveSummary: summary?.executiveSummary ?? "",
		topics: summary?.topics ?? [],
		matchedTopics: alert.matchedTopics,
		keyDecisions:
			options.keyDecisionLimit === undefined
				? keyDecisions
				: keyDecisions.slice(0, options.keyDecisionLimit),
		sentiment: summary?.sentiment,
		upcomingItems: summary?.upcomingItems ?? [],
		meetingUrl: meetingUrl(meeting, alert.meetingId),
		alertKind: alert.kind ?? "summary",
	};
}
export function meetingUrl(
	meeting: {
		_id?: string;
		slug?: string;
	},
	fallbackId?: string,
): string {
	return `${BASE_URL}/meeting/${meeting.slug ?? meeting._id ?? fallbackId}`;
}
export function emailSourceUrl(
	meetingSourceUrl: string | undefined,
	summarySourceUrl: string | undefined,
): string | undefined {
	const meetingSource = meetingSourceUrl?.trim();
	if (meetingSource) return meetingSource;
	const summarySource = summarySourceUrl?.trim();
	return summarySource || undefined;
}
export function shouldRetryDelivery(
	result: SendEmailResult,
	attemptCount: number,
): boolean {
	return result.retryable === true && attemptCount < MAX_DELIVERY_ATTEMPTS;
}
export function nextRetryAt(): number {
	return Date.now() + DELIVERY_RETRY_DELAY_MS;
}
export function deliveryError(
	result: SendEmailResult,
	fallback: string,
): string {
	return result.error ?? fallback;
}
export function terminalDeliveryError(
	result: SendEmailResult,
	fallback: string,
	attemptCount: number,
): string {
	const error = deliveryError(result, fallback);
	if (!result.retryable) return error;
	return `Retry attempts exhausted after ${attemptCount} attempts: ${error}`;
}
export async function recoverStaleDeliveryReservations(
	ctx: ServiceContext,
): Promise<void> {
	await ctx.call(internal.functions.alerts.mutations.recoverStaleQueuedAlerts, {
		staleBefore: Date.now() - DELIVERY_RESERVATION_TIMEOUT_MS,
		maxAttempts: MAX_DELIVERY_ATTEMPTS,
	});
}
export function digestDeliveryKey(
	frequency: "daily" | "weekly",
	userId: string,
	alertIds: string[],
): string {
	return `digest/${frequency}/${userId}/${hashString([...alertIds].sort().join("|"))}`;
}
export function hashString(value: string): string {
	let hash = 2166136261;
	for (let i = 0; i < value.length; i++) {
		hash ^= value.charCodeAt(i);
		hash = Math.imul(hash, 16777619);
	}
	return (hash >>> 0).toString(36);
}
