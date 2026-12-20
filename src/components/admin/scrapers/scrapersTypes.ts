export type ValidationDisplayRun = {
	status: string;
	sourceUrl: string;
	runId?: string;
	checks: Array<{
		name: string;
		status: string;
		message: string;
		details?: Array<{
			label: string;
			value: string;
		}>;
	}>;
	stats: {
		meetingsFound: number;
		documentReady: number;
		summaryReady: number;
		duplicates: number;
		errors: number;
	};
	meetingSample: Array<{
		title: string;
		meetingDate: number;
		sourceUrl: string;
		documentUrl?: string;
		documentReady: boolean;
		summaryReady: boolean;
		duplicate: boolean;
	}>;
	errors: Array<{
		message: string;
		url?: string;
		code?: string;
	}>;
};
