import type { Id } from "../../../../server/model";

export interface DiagnosisInfo {
	code: string;
	label: string;
	severity: "requeue" | "investigate" | "needs_feature";
	featureNeeded: string | null;
	description: string;
	investigationSteps: string[];
	investigationUrls: Array<{
		label: string;
		url: string;
	}>;
}

export interface MeetingRow {
	id: Id<"meetings">;
	title: string;
	status: "pending" | "processing" | "summarized" | "failed" | "skipped";
	meetingDate: number;
	sourceUrl: string | null;
	processingError: string | null;
	hasSummary: boolean;
	hasRawContent: boolean;
	isStaleProcessing?: boolean;
	diagnosis?: DiagnosisInfo | null;
}
