import type { Doc, Id } from "../../model";
import type { ServiceContext } from "../../procedure";
import {
	diagnoseMeeting,
	isLikelyDocumentUrl,
	mapJobStatusToScrapeStatus,
	normalizeUrl,
	percent,
} from "./meetingDiagnosis";

type Meeting = Doc<"meetings">;
type Municipality = Doc<"municipalities">;
type ScrapeJob = Doc<"scrapeJobs">;

interface EnrichedMeeting {
	meeting: Meeting;
	hasSummary: boolean;
	hasRawContent: boolean;
	sourceEqualsMeetingsPage: boolean;
	documentLikeSource: boolean;
	isStaleProcessing: boolean;
	isRequeueCandidate: boolean;
}

function enrichMeeting(
	meeting: Meeting,
	hasSummary: boolean,
	municipality: Municipality,
	staleProcessingCutoffMs: number,
): EnrichedMeeting {
	const hasRawContent = Boolean(
		meeting.rawContent && meeting.rawContent.trim().length > 0,
	);
	const sourceUrl = meeting.sourceUrl ?? "";
	const meetingsPageUrl = municipality.meetingsPageUrl;
	const sourceEqualsMeetingsPage =
		Boolean(sourceUrl) && meetingsPageUrl
			? normalizeUrl(sourceUrl) === normalizeUrl(meetingsPageUrl)
			: false;
	const documentLikeSource = isLikelyDocumentUrl(sourceUrl);
	const isStaleProcessing =
		meeting.status === "processing" &&
		(meeting.updatedAt ?? meeting.createdAt) < staleProcessingCutoffMs;
	const isRequeueCandidate =
		!hasSummary &&
		(meeting.status === "failed" ||
			meeting.status === "skipped" ||
			isStaleProcessing) &&
		Boolean(sourceUrl) &&
		(documentLikeSource || !sourceEqualsMeetingsPage);
	return {
		meeting,
		hasSummary,
		hasRawContent,
		sourceEqualsMeetingsPage,
		documentLikeSource,
		isStaleProcessing,
		isRequeueCandidate,
	};
}

async function loadEnrichedMeetings(
	ctx: ServiceContext,
	meetings: Meeting[],
	municipality: Municipality,
	staleProcessingCutoffMs: number,
): Promise<EnrichedMeeting[]> {
	return await Promise.all(
		meetings.map(async (meeting) => {
			const summary = await ctx.data
				.select("summaries")
				.orderBy(["meetingId", "_creationTime", "_id"])
				.where("meetingId", "=", meeting._id)
				.one();
			return enrichMeeting(
				meeting,
				Boolean(summary),
				municipality,
				staleProcessingCutoffMs,
			);
		}),
	);
}

function countStatuses(enriched: EnrichedMeeting[]) {
	const statusCounts = {
		pending: 0,
		processing: 0,
		summarized: 0,
		failed: 0,
		skipped: 0,
		staleProcessing: 0,
		activeProcessing: 0,
	};
	for (const item of enriched) {
		statusCounts[item.meeting.status]++;
		if (item.isStaleProcessing) {
			statusCounts.staleProcessing++;
		}
	}
	statusCounts.activeProcessing =
		statusCounts.processing - statusCounts.staleProcessing;
	return statusCounts;
}

function sampleMeetings(
	items: EnrichedMeeting[],
	sampleLimit: number,
	municipality: Municipality,
) {
	return items.slice(0, sampleLimit).map((item) => ({
		id: item.meeting._id,
		title: item.meeting.title,
		status: item.meeting.status,
		meetingDate: item.meeting.meetingDate,
		sourceUrl: item.meeting.sourceUrl ?? null,
		processingError: item.meeting.processingError ?? null,
		hasSummary: item.hasSummary,
		hasRawContent: item.hasRawContent,
		isStaleProcessing: item.isStaleProcessing,
		diagnosis: diagnoseMeeting({
			sourceUrl: item.meeting.sourceUrl ?? null,
			meetingsPageUrl: municipality.meetingsPageUrl ?? null,
			processingError: item.meeting.processingError ?? null,
			hasRawContent: item.hasRawContent,
			hasSummary: item.hasSummary,
			status: item.meeting.status,
			sourceEqualsMeetingsPage: item.sourceEqualsMeetingsPage,
			documentLikeSource: item.documentLikeSource,
		}),
	}));
}

function summarizeMunicipality(
	municipality: Municipality,
	latestScrapeJob: ScrapeJob | null,
) {
	const scrapeStatusFromJob = latestScrapeJob
		? mapJobStatusToScrapeStatus(latestScrapeJob.status)
		: null;
	const latestScrapeAt =
		latestScrapeJob?.completedAt ??
		latestScrapeJob?.startedAt ??
		latestScrapeJob?.createdAt ??
		municipality.lastScrapedAt ??
		null;
	const scrapeStatus =
		scrapeStatusFromJob ?? municipality.lastScrapeStatus ?? null;
	const scrapeStatusSource = latestScrapeJob ? "job" : "municipality";
	return {
		id: municipality._id,
		name: municipality.name,
		state: municipality.state,
		platform: municipality.platform,
		meetingsPageUrl: municipality.meetingsPageUrl ?? null,
		lastScrapedAt: latestScrapeAt,
		lastScrapeStatus: scrapeStatus,
		lastScrapeStatusSource: scrapeStatusSource,
		lastScrapeError: municipality.lastScrapeError ?? null,
		latestScrapeJob: latestScrapeJob
			? {
					id: latestScrapeJob._id,
					status: latestScrapeJob.status,
					startedAt: latestScrapeJob.startedAt ?? null,
					completedAt: latestScrapeJob.completedAt ?? null,
					meetingsFound: latestScrapeJob.meetingsFound ?? 0,
					meetingsCreated: latestScrapeJob.meetingsCreated ?? 0,
					meetingsFailed: latestScrapeJob.meetingsFailed ?? 0,
				}
			: null,
	};
}

function healthStatusFor(
	summaryCount: number,
	meetingCount: number,
	statusCounts: ReturnType<typeof countStatuses>,
) {
	if (summaryCount === 0 && meetingCount > 0) return "no_summaries";
	if (statusCounts.staleProcessing > 0) return "stale_processing";
	if (statusCounts.failed > 0) return "failing";
	return "healthy";
}

export interface InvestigationInput {
	municipalityId: Id<"municipalities">;
	municipality: Municipality;
	sampleLimit: number;
	staleMinutes: number;
	staleProcessingCutoffMs: number;
}

export async function buildMunicipalityInvestigation(
	ctx: ServiceContext,
	input: InvestigationInput,
) {
	const { municipalityId, municipality, sampleLimit, staleMinutes } = input;
	const latestScrapeJob = await ctx.data
		.select("scrapeJobs")
		.orderBy(["municipalityId", "_creationTime", "_id"])
		.where("municipalityId", "=", municipalityId)
		.direction("desc")
		.one();
	const meetings = await ctx.data
		.select("meetings")
		.orderBy(["municipalityId", "meetingDate", "_creationTime", "_id"])
		.where("municipalityId", "=", municipalityId)
		.direction("desc")
		.all();
	const enriched = await loadEnrichedMeetings(
		ctx,
		meetings,
		municipality,
		input.staleProcessingCutoffMs,
	);
	const statusCounts = countStatuses(enriched);
	const noSummary = enriched.filter((item) => !item.hasSummary);
	const failed = enriched.filter((item) => item.meeting.status === "failed");
	const skipped = enriched.filter((item) => item.meeting.status === "skipped");
	const requeueCandidates = enriched.filter((item) => item.isRequeueCandidate);
	const staleProcessing = enriched.filter((item) => item.isStaleProcessing);
	const sourceEqualsMeetingsPage = enriched.filter(
		(item) => item.sourceEqualsMeetingsPage,
	);
	const docLikeSource = enriched.filter((item) => item.documentLikeSource);
	const withRawContent = enriched.filter((item) => item.hasRawContent);
	const withSummary = enriched.filter((item) => item.hasSummary);
	const sample = (items: EnrichedMeeting[]) =>
		sampleMeetings(items, sampleLimit, municipality);
	return {
		municipality: summarizeMunicipality(municipality, latestScrapeJob),
		totals: {
			meetings: meetings.length,
			summaries: withSummary.length,
			withRawContent: withRawContent.length,
			documentLikeSource: docLikeSource.length,
			sourceEqualsMeetingsPage: sourceEqualsMeetingsPage.length,
			requeueCandidates: requeueCandidates.length,
		},
		statuses: statusCounts,
		health: {
			status: healthStatusFor(
				withSummary.length,
				meetings.length,
				statusCounts,
			),
			staleMinutes,
		},
		coverage: {
			summaryPct: percent(withSummary.length, meetings.length),
			rawContentPct: percent(withRawContent.length, meetings.length),
			documentLikeSourcePct: percent(docLikeSource.length, meetings.length),
			noSummaryPct: percent(noSummary.length, meetings.length),
		},
		samples: {
			requeueCandidates: sample(requeueCandidates),
			noSummary: sample(noSummary),
			failed: sample(failed),
			skipped: sample(skipped),
			staleProcessing: sample(staleProcessing),
			sourceEqualsMeetingsPage: sample(sourceEqualsMeetingsPage),
		},
	};
}
