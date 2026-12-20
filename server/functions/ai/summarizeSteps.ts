import { internal } from "../../api";
import type { Id } from "../../id";
import type { ServiceContext } from "../../procedure";
import { hydrateContentFromSourceUrl } from "./contentHydration";
import type { ParsedSummary } from "./summaryParsing";

export type SummaryKind = "summary" | "agenda_preview";

/** Load the meeting, extracting document text or hydrating from the source URL when needed. */
export async function loadMeetingForSummary(
	ctx: ServiceContext,
	meetingId: Id<"meetings">,
) {
	// 2. Get meeting with municipality
	let meeting = await ctx.call(
		internal.functions.ai.queries.getMeetingForProcessing,
		{
			meetingId,
		},
	);
	if (!meeting) {
		throw new Error("Meeting not found");
	}
	// 2a. If no rawContent but has document, try to extract
	if (!meeting.rawContent && meeting.documentId) {
		const extractResult = await ctx.call(
			internal.functions.ai.extractPdf.extractPdf,
			{ meetingId: meetingId },
		);
		if (!extractResult.success) {
			throw new Error(
				extractResult.error ?? "Failed to extract document content",
			);
		}
		// Re-fetch meeting with updated content
		meeting = await ctx.call(
			internal.functions.ai.queries.getMeetingForProcessing,
			{
				meetingId,
			},
		);
		if (!meeting) {
			throw new Error("Meeting not found after extraction");
		}
	}
	// 2b. If still no content, try hydrating from the stored source URL.
	if (!meeting.rawContent && meeting.sourceUrl) {
		const hydratedContent = await hydrateContentFromSourceUrl({
			sourceUrl: meeting.sourceUrl,
			meetingsPageUrl: meeting.municipality?.meetingsPageUrl,
		});
		if (hydratedContent) {
			await ctx.call(internal.functions.ai.mutations.updateMeetingContent, {
				meetingId,
				rawContent: hydratedContent,
			});
			meeting = await ctx.call(
				internal.functions.ai.queries.getMeetingForProcessing,
				{
					meetingId,
				},
			);
			if (!meeting) {
				throw new Error("Meeting not found after source URL hydration");
			}
		}
	}
	if (!meeting || !meeting.rawContent) {
		throw new Error("Meeting has no content to summarize");
	}
	return { meeting, rawContent: meeting.rawContent };
}

export async function saveSummaryAndTriggerAlerts(
	ctx: ServiceContext,
	{
		meetingId,
		summaryKind,
		summary,
		startTime,
	}: {
		meetingId: Id<"meetings">;
		summaryKind: SummaryKind;
		summary: ParsedSummary;
		startTime: number;
	},
) {
	// 6. Create the summary record
	const processingTimeMs = Date.now() - startTime;
	const summaryId = await ctx.call(
		internal.functions.ai.mutations.createSummary,
		{
			meetingId,
			kind: summaryKind,
			summary: {
				...summary,
				modelUsed: "anthropic/claude-sonnet-4",
				promptVersion: "1.0",
				processingTimeMs,
			},
		},
	);
	// 7. Update meeting status. Agenda previews keep the meeting pending
	// so final post-meeting summarization can still run after the date.
	await ctx.call(internal.functions.ai.mutations.updateMeetingStatus, {
		meetingId,
		status: summaryKind === "agenda_preview" ? "pending" : "summarized",
	});
	// 8. Trigger alert generation for the summary record just created.
	await ctx.call(internal.functions.alerts.mutations.generateAlerts, {
		summaryId,
		meetingId,
	});
}

export async function recordSummaryFailure(
	ctx: ServiceContext,
	{
		meetingId,
		summaryKind,
		errorMessage,
	}: {
		meetingId: Id<"meetings">;
		summaryKind: SummaryKind;
		errorMessage: string;
	},
) {
	// Agenda preview failures should not block final post-meeting processing.
	try {
		await ctx.call(internal.functions.ai.mutations.updateMeetingStatus, {
			meetingId,
			status: summaryKind === "agenda_preview" ? "pending" : "failed",
			error: errorMessage,
		});
	} catch {
		// Ignore error in error handler
	}
	console.error(`Failed to summarize meeting ${meetingId}:`, errorMessage);
}
