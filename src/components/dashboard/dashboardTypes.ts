import type { Id } from "../../../server/model";

export interface FeedItemType {
	_id: Id<"alerts">;
	kind: "summary" | "agenda_preview";
	createdAt: number;
	sentAt?: number;
	readAt?: number;
	matchedTopics: string[];
	isNew: boolean;
	meeting: {
		_id: Id<"meetings">;
		slug?: string;
		title: string;
		meetingType: string;
		meetingDate: number;
	} | null;
	summary: {
		_id: Id<"summaries">;
		executiveSummary: string;
		topics: string[];
	} | null;
	municipality: {
		_id: Id<"municipalities">;
		name: string;
		state: string;
	} | null;
}
