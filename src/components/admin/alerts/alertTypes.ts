export type DeliveryHealthFilter =
	| "all"
	| "failed"
	| "retrying"
	| "stale_queued"
	| "queued"
	| "pending";

export type AlertStatus = "pending" | "queued" | "sent" | "failed" | "skipped";

export type DeliveryAlertRow = {
	_id: string;
	status: AlertStatus;
	createdAt: number;
	scheduledFor?: number;
	sentAt?: number;
	deliveryError?: string;
	deliveryKey?: string;
	deliveryAttemptCount: number;
	lastDeliveryAttemptAt?: number;
	nextDeliveryAttemptAt?: number;
	deliveryFailureKind?: "retryable" | "permanent";
	providerMessageId?: string;
	isStaleQueued: boolean;
	isRetrying: boolean;
	isExhausted: boolean;
	userEmail: string;
	userName?: string;
	meetingTitle: string;
	meetingDate?: number;
	municipalityName: string;
	municipalityState: string;
	alertFrequency: string | null;
};
