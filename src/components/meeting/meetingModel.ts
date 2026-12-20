import type { PublicCoverageBadge } from "@/components/CoverageReliabilityBadge";
import type { Id } from "../../../server/model";

export const meetingTypeLabels: Record<string, string> = {
	city_council: "City Council",
	school_board: "School Board",
	planning_commission: "Planning Commission",
	zoning_board: "Zoning Board",
	budget_committee: "Budget Committee",
	other: "Other",
};

export const sentimentConfig: Record<
	string,
	{
		label: string;
		className: string;
	}
> = {
	routine: {
		label: "Routine",
		className: "bg-muted text-muted-foreground",
	},
	contentious: {
		label: "Contentious",
		className: "bg-amber-500/10 text-amber-500",
	},
	celebratory: {
		label: "Celebratory",
		className: "bg-emerald-500/10 text-emerald-500",
	},
	urgent: {
		label: "Urgent",
		className: "bg-red-500/10 text-red-500",
	},
};

export interface MeetingData {
	_id: Id<"meetings">;
	_creationTime: number;
	createdAt: number;
	updatedAt: number;
	municipalityId: Id<"municipalities">;
	title: string;
	slug?: string;
	meetingType: string;
	meetingDate: number;
	status: "pending" | "processing" | "summarized" | "failed" | "skipped";
	sourceUrl?: string;
	sourceType?: "scraped" | "uploaded" | "manual_entry";
	contentHash?: string;
	rawContent?: string;
	processingError?: string;
	summary: {
		executiveSummary: string;
		keyDecisions: Array<{
			title: string;
			description: string;
			voteResult?: {
				yes: number;
				no: number;
				abstain: number;
				passed: boolean;
			};
			topics: string[];
			importance?: "high" | "medium" | "low";
		}>;
		discussionTopics: Array<{
			topic: string;
			summary: string;
			category: string;
		}>;
		publicComments?: {
			count: number;
			summary: string;
			themes: string[];
			sentiment?: "positive" | "negative" | "mixed" | "neutral";
		};
		upcomingItems: Array<{
			title: string;
			expectedDate?: string;
		}>;
		topics: string[];
		sentiment?: "routine" | "contentious" | "celebratory" | "urgent";
		modelUsed?: string;
		promptVersion?: string;
		processingTimeMs?: number;
		createdAt?: number;
		sourceUrl?: string;
		sourceType?: "scraped" | "uploaded" | "manual_entry";
		sourceContentHash?: string;
		status?: "summarized" | "failed" | "skipped";
		error?: string;
	} | null;
	municipality: {
		_id: Id<"municipalities">;
		name: string;
		state: string;
		slug?: string;
		lastScrapedAt?: number;
		coverageBadge?: PublicCoverageBadge;
	} | null;
}
