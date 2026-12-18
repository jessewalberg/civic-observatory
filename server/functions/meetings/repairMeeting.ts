import { internal } from "../../api";
import type { Doc } from "../../model";
import type { ServiceContext } from "../../procedure";
import {
	getFinalSummaryForMeeting,
	summarizeArgsForMeeting,
} from "./mutationHelpers";

export type RepairCounter =
	| "normalizedToSummarized"
	| "resetStaleProcessing"
	| "repairedInvalidSummarized"
	| "requeuedFailedOrSkipped"
	| "ensuredPendingQueued"
	| "skippedNoSource";

async function enqueueSummary(ctx: ServiceContext, meeting: Doc<"meetings">) {
	await ctx.jobs.enqueue(
		0,
		internal.functions.ai.summarize.summarizeMeeting,
		summarizeArgsForMeeting(meeting._id, meeting.meetingDate),
	);
}

// Reset to pending and queue summarization, unless there is nothing to fetch.
async function requeueWhenSourced(
	ctx: ServiceContext,
	meeting: Doc<"meetings">,
	hasAnySource: boolean,
	counter: RepairCounter,
): Promise<RepairCounter> {
	if (!hasAnySource) return "skippedNoSource";
	await ctx.data.update(meeting._id, {
		status: "pending",
		processingError: undefined,
		updatedAt: Date.now(),
	});
	await enqueueSummary(ctx, meeting);
	return counter;
}

export function hasAnySourceFor(meeting: Doc<"meetings">): boolean {
	return (
		(meeting.rawContent?.trim().length ?? 0) > 0 ||
		(meeting.sourceUrl?.trim().length ?? 0) > 0 ||
		Boolean(meeting.documentId)
	);
}

// Normalize one meeting's status and queue any missing summarization.
// Returns which counter to bump (null when nothing changed).
export async function repairMeeting(
	ctx: ServiceContext,
	meeting: Doc<"meetings">,
	staleCutoffMs: number,
): Promise<RepairCounter | null> {
	const summary = await getFinalSummaryForMeeting(ctx, meeting._id);
	const hasAnySource = hasAnySourceFor(meeting);
	const isStaleProcessing =
		meeting.status === "processing" &&
		(meeting.updatedAt ?? meeting.createdAt) <= staleCutoffMs;
	if (summary) {
		if (meeting.status === "summarized") return null;
		await ctx.data.update(meeting._id, {
			status: "summarized",
			processingError: undefined,
			updatedAt: Date.now(),
		});
		return "normalizedToSummarized";
	}
	// Status says summarized but summary row is missing: repair and retry.
	if (meeting.status === "summarized") {
		return await requeueWhenSourced(
			ctx,
			meeting,
			hasAnySource,
			"repairedInvalidSummarized",
		);
	}
	if (isStaleProcessing) {
		return await requeueWhenSourced(
			ctx,
			meeting,
			hasAnySource,
			"resetStaleProcessing",
		);
	}
	if (meeting.status === "failed" || meeting.status === "skipped") {
		return await requeueWhenSourced(
			ctx,
			meeting,
			hasAnySource,
			"requeuedFailedOrSkipped",
		);
	}
	// Ensure pending items are actually queued at least once.
	if (meeting.status === "pending" && hasAnySource) {
		await enqueueSummary(ctx, meeting);
		return "ensuredPendingQueued";
	}
	return null;
}
