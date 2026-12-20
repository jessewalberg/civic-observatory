// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════
export interface MeetingData {
	title: string;
	meetingType: string;
	meetingDate: number;
	municipalityName: string;
	municipalityState: string;
	executiveSummary: string;
	topics: string[];
	matchedTopics: string[];
	keyDecisions: Array<{
		title: string;
		description: string;
		importance?: "high" | "medium" | "low";
		voteResult?: {
			yes: number;
			no: number;
			passed: boolean;
		};
	}>;
	sentiment?: "routine" | "contentious" | "celebratory" | "urgent";
	upcomingItems?: Array<{
		title: string;
		expectedDate?: string;
	}>;
	meetingUrl: string;
	sourceUrl?: string;
	alertKind?: "summary" | "agenda_preview";
}
export interface EmailParams {
	userName?: string;
	unsubscribeUrl: string;
	manageSubscriptionsUrl: string;
	baseUrl: string;
}
