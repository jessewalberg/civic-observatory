import type { Id } from "../../../server/model";

export interface Subscription {
	_id: Id<"subscriptions">;
	userId: Id<"users">;
	municipalityId: Id<"municipalities">;
	topicFilters?: string[];
	meetingTypes?: string[];
	keywordsInclude?: string[];
	keywordsExclude?: string[];
	alertFrequency: "immediate" | "daily" | "weekly";
	emailEnabled: boolean;
	agendaAlertsEnabled?: boolean;
	isActive: boolean;
	municipality?: {
		_id: Id<"municipalities">;
		slug?: string;
		name: string;
		state: string;
	} | null;
}
