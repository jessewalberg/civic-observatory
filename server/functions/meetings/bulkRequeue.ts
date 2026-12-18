import { internal } from "../../api";
import type { Doc, Id } from "../../model";
import type { ServiceContext } from "../../procedure";
import { isLikelyDocumentUrl, normalizeUrl } from "./meetingDiagnosis";
import {
	getFinalSummaryForMeeting,
	isRequeueStatus,
	summarizeArgsForMeeting,
} from "./mutationHelpers";

export interface RequeueFailure {
	id: Id<"meetings">;
	title: string;
	error: string;
}

export async function collectRequeueCandidates(
	ctx: ServiceContext,
	municipality: Doc<"municipalities">,
	meetings: Doc<"meetings">[],
): Promise<Doc<"meetings">[]> {
	const candidates: Doc<"meetings">[] = [];
	for (const meeting of meetings) {
		if (!isRequeueStatus(meeting.status)) {
			continue;
		}
		if (!meeting.sourceUrl || meeting.sourceUrl.trim().length === 0) {
			continue;
		}
		const meetingsPageUrl = municipality.meetingsPageUrl;
		const sourceEqualsMeetingsPage = meetingsPageUrl
			? normalizeUrl(meeting.sourceUrl) === normalizeUrl(meetingsPageUrl)
			: false;
		if (!isLikelyDocumentUrl(meeting.sourceUrl) && sourceEqualsMeetingsPage) {
			continue;
		}
		const existingSummary = await getFinalSummaryForMeeting(ctx, meeting._id);
		if (existingSummary) {
			continue;
		}
		candidates.push(meeting);
	}
	return candidates;
}

async function resetAndEnqueue(ctx: ServiceContext, meeting: Doc<"meetings">) {
	await ctx.data.update(meeting._id, {
		status: "pending",
		processingError: undefined,
		updatedAt: Date.now(),
	});
	await ctx.jobs.enqueue(
		0,
		internal.functions.ai.summarize.summarizeMeeting,
		summarizeArgsForMeeting(meeting._id, meeting.meetingDate),
	);
}

export async function requeueSelected(
	ctx: ServiceContext,
	selected: Doc<"meetings">[],
): Promise<{ requeuedCount: number; failures: RequeueFailure[] }> {
	const failures: RequeueFailure[] = [];
	let requeuedCount = 0;
	for (const meeting of selected) {
		try {
			await resetAndEnqueue(ctx, meeting);
			requeuedCount++;
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Unknown requeue error";
			failures.push({
				id: meeting._id,
				title: meeting.title,
				error: message,
			});
		}
	}
	return { requeuedCount, failures };
}

export async function requeueStuck(
	ctx: ServiceContext,
	selected: Doc<"meetings">[],
): Promise<{ requeued: number; failures: RequeueFailure[] }> {
	let requeued = 0;
	const failures: RequeueFailure[] = [];
	for (const meeting of selected) {
		try {
			const existingSummary = await getFinalSummaryForMeeting(ctx, meeting._id);
			if (existingSummary) {
				continue;
			}
			await resetAndEnqueue(ctx, meeting);
			requeued++;
		} catch (error) {
			failures.push({
				id: meeting._id,
				title: meeting.title,
				error: error instanceof Error ? error.message : "Unknown error",
			});
		}
	}
	return { requeued, failures };
}
