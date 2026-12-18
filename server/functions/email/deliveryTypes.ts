import type { Doc, Id } from "../../model";

export type SendEmailResult = {
	success: boolean;
	error?: string;
	id?: string;
	retryable?: boolean;
};
export type DigestResults = {
	scheduled?: number;
	sent: number;
	failed: number;
	retrying: number;
	errors: string[];
};
export type DeliveryReservation = {
	reserved: boolean;
	alreadySent: boolean;
	missing?: boolean;
	attemptCount: number;
	providerMessageId?: string;
};
export type PendingAlert = {
	alert: Doc<"alerts">;
	user: {
		_id: Id<"users">;
		email: string;
		name?: string;
	};
	meeting: Pick<
		Doc<"meetings">,
		"_id" | "slug" | "title" | "meetingType" | "meetingDate" | "sourceUrl"
	>;
	municipality: Pick<
		Doc<"municipalities">,
		"_id" | "slug" | "name" | "state"
	> | null;
	summary: Pick<
		Doc<"summaries">,
		| "_id"
		| "executiveSummary"
		| "topics"
		| "keyDecisions"
		| "sentiment"
		| "upcomingItems"
		| "sourceUrl"
	> | null;
};
export type DigestAlert = {
	alert: Doc<"alerts">;
	meeting: Pick<
		Doc<"meetings">,
		"_id" | "slug" | "title" | "meetingType" | "meetingDate" | "sourceUrl"
	>;
	municipality: Pick<Doc<"municipalities">, "slug" | "name" | "state"> | null;
	summary: Pick<
		Doc<"summaries">,
		| "executiveSummary"
		| "topics"
		| "keyDecisions"
		| "sentiment"
		| "upcomingItems"
		| "sourceUrl"
	> | null;
};
export type UserDigest = {
	user: {
		_id: Id<"users">;
		email: string;
		name?: string;
	};
	alerts: DigestAlert[];
};
export type MeetingDataSource = {
	alert: Doc<"alerts">;
	meeting: Pick<
		Doc<"meetings">,
		"_id" | "slug" | "title" | "meetingType" | "meetingDate" | "sourceUrl"
	>;
	municipality:
		| Pick<Doc<"municipalities">, "_id" | "slug" | "name" | "state">
		| Pick<Doc<"municipalities">, "slug" | "name" | "state">
		| null;
	summary: Pick<
		Doc<"summaries">,
		| "executiveSummary"
		| "topics"
		| "keyDecisions"
		| "sentiment"
		| "upcomingItems"
		| "sourceUrl"
	> | null;
};
