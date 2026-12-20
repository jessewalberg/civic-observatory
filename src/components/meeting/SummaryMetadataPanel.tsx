import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getMeetingSourceTrust } from "@/lib/meetingTrust";
import { formatDate } from "@/lib/utils";

type SummaryMetadataMeeting = {
	status: "pending" | "processing" | "summarized" | "failed" | "skipped";
	sourceUrl?: string | null;
	sourceType?: "scraped" | "uploaded" | "manual_entry" | null;
	contentHash?: string | null;
	processingError?: string | null;
	updatedAt?: number | null;
	municipality?: {
		lastScrapedAt?: number | null;
	} | null;
	summary: {
		modelUsed?: string | null;
		promptVersion?: string | null;
		processingTimeMs?: number | null;
		createdAt?: number | null;
		sourceUrl?: string | null;
		sourceType?: "scraped" | "uploaded" | "manual_entry" | null;
		sourceContentHash?: string | null;
		status?: "summarized" | "failed" | "skipped" | null;
		error?: string | null;
	} | null;
};

export function SummaryMetadataPanel({
	meeting,
}: {
	meeting: SummaryMetadataMeeting;
}) {
	if (!meeting.summary) return null;
	const trust = getMeetingSourceTrust(meeting);
	const reviewStatus = aiReviewStatusLabel(meeting.summary.status);
	const lastCheckedAt = meeting.municipality?.lastScrapedAt ?? null;
	const fallbackUpdatedAt = meeting.updatedAt ?? null;
	const checkedOrUpdatedAt = lastCheckedAt ?? fallbackUpdatedAt;
	const rows = [
		{ label: "AI review status", value: reviewStatus },
		{ label: "Model", value: meeting.summary.modelUsed },
		{ label: "Prompt", value: meeting.summary.promptVersion },
		{
			label: "Processing time",
			value:
				typeof meeting.summary.processingTimeMs === "number"
					? formatProcessingTime(meeting.summary.processingTimeMs)
					: null,
		},
		{
			label: "Summary created",
			value:
				typeof meeting.summary.createdAt === "number"
					? formatDate(meeting.summary.createdAt)
					: null,
		},
		{ label: "Source type", value: trust.sourceTypeLabel },
		{
			label: lastCheckedAt ? "Last checked" : "Record updated",
			value:
				typeof checkedOrUpdatedAt === "number"
					? formatDate(checkedOrUpdatedAt)
					: null,
		},
	].filter(
		(
			row,
		): row is {
			label: string;
			value: string;
		} => Boolean(row.value),
	);
	return (
		<Card className="border-border/50 bg-card/70">
			<div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
				<div>
					<h2 className="font-display text-lg font-semibold text-foreground">
						AI summary details
					</h2>
					<p className="text-sm text-muted-foreground">
						Civic Observatory AI analysis, not official minutes.
					</p>
				</div>
				<Badge variant="outline" className="w-fit">
					{reviewStatus}
				</Badge>
			</div>

			<dl className="grid gap-3 sm:grid-cols-2">
				{rows.map((row) => (
					<div
						key={row.label}
						className="rounded-lg border border-border/50 bg-background/40 p-3"
					>
						<dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
							{row.label}
						</dt>
						<dd className="mt-1 text-sm text-foreground">{row.value}</dd>
					</div>
				))}
			</dl>
		</Card>
	);
}

function aiReviewStatusLabel(
	status: "summarized" | "failed" | "skipped" | null | undefined,
): string {
	if (status === "failed") return "AI-generated, failed";
	if (status === "skipped") return "AI generation skipped";
	return "AI-generated, unreviewed";
}

function formatProcessingTime(milliseconds: number): string {
	if (milliseconds < 1000) return `${milliseconds}ms`;
	const seconds = milliseconds / 1000;
	if (seconds < 60) {
		return `${Number(seconds.toFixed(1))}s`;
	}
	const minutes = Math.floor(seconds / 60);
	const remainingSeconds = Math.round(seconds % 60);
	return remainingSeconds > 0
		? `${minutes}m ${remainingSeconds}s`
		: `${minutes}m`;
}
