import type { UserTier } from "@/lib/subscriptionOptions";
import type { Id } from "../../../server/model";

export const EMPTY_FILTERS: string[] = [];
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
}
export interface SubscriptionModalProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	municipalityId: Id<"municipalities">;
	municipalityName: string;
	existingSubscription?: Subscription | null;
	defaultTopicFilters?: string[];
	defaultMeetingTypes?: string[];
	userTier?: UserTier;
}
