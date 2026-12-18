export type CoverageStatus = "published" | "unpublished" | "paused";

export type OnboardingChecklistRow = {
	municipality: {
		id: string;
		name: string;
		state: string;
		meetingsPageUrl?: string | null;
		platform: "granicus" | "civicplus" | "generic" | "manual";
		coverageStatus?: CoverageStatus;
		coverageStatusReason?: string | null;
		coverageStatusOverrideReason?: string | null;
		coverageStatusUpdatedAt?: number | null;
		isActive: boolean;
		isVerified: boolean;
	};
	overallStatus: "completed" | "blocked" | "failed" | "next-action";
	nextAction: string | null;
	steps: Array<{
		key:
			| "source_url"
			| "platform_detection"
			| "test_scrape"
			| "first_summary"
			| "publish_state";
		label: string;
		status: "completed" | "blocked" | "failed" | "next-action";
		detail: string;
		nextAction: string | null;
		updatedAt: number | null;
	}>;
};
