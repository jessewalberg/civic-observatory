import { internal } from "../../api";
import type { Doc, Id } from "../../model";
import type { ServiceContext } from "../../procedure";
import type {
	ScrapedMeeting,
	Scraper,
	ScraperConfig,
	ScraperError,
} from "../../scrapers/types";
import { normalizeUrl } from "../../scrapers/utils";

// Result types for actions
export interface RunScraperResult {
	success: boolean;
	error?: string;
	jobId?: Id<"scrapeJobs">;
	stats?: {
		found: number;
		created: number;
		skipped: number;
		failed: number;
	};
}

export function isLikelyDocumentUrl(url: string): boolean {
	return (
		/\.pdf(\?|#|$)/i.test(url) ||
		/\/ViewFile/i.test(url) ||
		/\/View\.ashx/i.test(url)
	);
}
export function urlsMatch(a: string, b?: string): boolean {
	if (!b) return false;
	return normalizeUrl(a) === normalizeUrl(b);
}
export function alternateSourceUrlsForMeeting(
	meeting: ScrapedMeeting,
): string[] | undefined {
	if (
		!meeting.documentUrl ||
		urlsMatch(meeting.documentUrl, meeting.sourceUrl)
	) {
		return undefined;
	}
	return [meeting.documentUrl];
}
export function shouldQueueSummarization(args: {
	rawContent?: string;
	sourceUrl: string;
	meetingsPageUrl?: string;
}): boolean {
	if (args.rawContent && args.rawContent.trim().length > 0) {
		return true;
	}
	if (isLikelyDocumentUrl(args.sourceUrl)) {
		return true;
	}
	return !urlsMatch(args.sourceUrl, args.meetingsPageUrl);
}

/** Mark a scrape job failed with a single error message. */
export async function failScrapeJob(
	ctx: ServiceContext,
	jobId: Id<"scrapeJobs">,
	message: string,
) {
	await ctx.call(internal.functions.scrapers.mutations.updateScrapeJobStatus, {
		jobId,
		status: "failed",
		completedAt: Date.now(),
		errors: [
			{
				message,
				timestamp: Date.now(),
			},
		],
	});
}

type MeetingContentContext = {
	scraper: Scraper;
	scraperConfig: ScraperConfig | undefined;
	meetingsPageUrl: string;
};

/** Resolve meeting text: listing content, document page, then the source page. */
async function resolveMeetingContent(
	{ scraper, scraperConfig, meetingsPageUrl }: MeetingContentContext,
	meeting: ScrapedMeeting,
): Promise<string | undefined> {
	const sourceUrlForMeeting = meeting.sourceUrl;
	// Extract content if we have a document URL
	let rawContent = meeting.rawContent;
	if (!rawContent && meeting.documentUrl) {
		// For PDFs, we'll handle extraction during summarization
		// For HTML pages, try to extract now
		if (!isLikelyDocumentUrl(meeting.documentUrl)) {
			rawContent =
				(await scraper.extractContent(meeting.documentUrl, scraperConfig)) ??
				undefined;
		}
	}
	// If we still have no content, try the source URL when it isn't the listing page.
	if (
		!rawContent &&
		sourceUrlForMeeting &&
		!isLikelyDocumentUrl(sourceUrlForMeeting) &&
		!urlsMatch(sourceUrlForMeeting, meetingsPageUrl)
	) {
		rawContent =
			(await scraper.extractContent(sourceUrlForMeeting, scraperConfig)) ??
			undefined;
	}
	return rawContent;
}

/** Create one scraped meeting; returns whether it was created or skipped. */
async function processScrapedMeeting(
	ctx: ServiceContext,
	{
		municipalityId,
		jobId,
		contentContext,
		meeting,
	}: {
		municipalityId: Id<"municipalities">;
		jobId: Id<"scrapeJobs">;
		contentContext: MeetingContentContext;
		meeting: ScrapedMeeting;
	},
): Promise<"created" | "skipped"> {
	const { meetingsPageUrl } = contentContext;
	const sourceUrlForMeeting = meeting.sourceUrl;
	const alternateSourceUrls = alternateSourceUrlsForMeeting(meeting);
	// Check for duplicates
	const existing = await ctx.call(
		internal.functions.scrapers.queries.checkMeetingExists,
		{
			municipalityId,
			contentHash: meeting.contentHash,
			sourceUrl: sourceUrlForMeeting,
			alternateSourceUrls,
		},
	);
	if (existing.exists) {
		if (existing.reason === "source_url" && existing.meetingId) {
			await ctx.call(
				internal.functions.scrapers.mutations.refreshExistingMeetingFromScrape,
				{
					meetingId: existing.meetingId,
					sourceUrl: sourceUrlForMeeting,
					contentHash: meeting.contentHash,
					scrapeJobId: jobId,
				},
			);
		}
		return "skipped";
	}
	const rawContent = await resolveMeetingContent(contentContext, meeting);
	// Skip meetings where we have no content and the source URL
	// is just the listings page — these can never be summarized.
	if (!rawContent && urlsMatch(sourceUrlForMeeting, meetingsPageUrl)) {
		return "skipped";
	}
	// Create meeting record
	const meetingId = await ctx.call(
		internal.functions.scrapers.mutations.createMeetingFromScrape,
		{
			municipalityId,
			title: meeting.title,
			meetingType: meeting.meetingType,
			meetingDate: meeting.meetingDate,
			sourceUrl: sourceUrlForMeeting,
			rawContent,
			contentHash: meeting.contentHash,
			scrapeJobId: jobId,
		},
	);
	const isFutureMeeting = meeting.meetingDate > Date.now();
	if (
		shouldQueueSummarization({
			rawContent,
			sourceUrl: sourceUrlForMeeting,
			meetingsPageUrl,
		})
	) {
		await ctx.jobs.enqueue(
			0,
			internal.functions.ai.summarize.summarizeMeeting,
			{
				meetingId,
				kind: isFutureMeeting ? "agenda_preview" : "summary",
			},
		);
	}
	return "created";
}

/** Process every scraped meeting, counting outcomes and recording per-meeting failures. */
async function processScrapedMeetings(
	ctx: ServiceContext,
	{
		municipalityId,
		jobId,
		contentContext,
		meetings,
	}: {
		municipalityId: Id<"municipalities">;
		jobId: Id<"scrapeJobs">;
		contentContext: MeetingContentContext;
		meetings: ScrapedMeeting[];
	},
) {
	let meetingsCreated = 0;
	let meetingsSkipped = 0;
	let meetingsFailed = 0;
	for (const meeting of meetings) {
		try {
			const outcome = await processScrapedMeeting(ctx, {
				municipalityId,
				jobId,
				contentContext,
				meeting,
			});
			if (outcome === "created") meetingsCreated++;
			else meetingsSkipped++;
		} catch (error) {
			meetingsFailed++;
			await ctx.call(internal.functions.scrapers.mutations.addScrapeJobError, {
				jobId,
				error: {
					message:
						error instanceof Error
							? error.message
							: "Failed to process meeting",
					url: meeting.sourceUrl,
					timestamp: Date.now(),
				},
			});
		}
	}
	return { meetingsCreated, meetingsSkipped, meetingsFailed };
}

/** Select a scraper, run it and persist the job and municipality outcome. */
export async function executeScrape(
	ctx: ServiceContext,
	{
		municipalityId,
		jobId,
		scraper,
		scraperConfig,
		meetingsPageUrl,
	}: {
		municipalityId: Id<"municipalities">;
		jobId: Id<"scrapeJobs">;
		scraper: Scraper;
		scraperConfig: ScraperConfig | undefined;
		meetingsPageUrl: string;
	},
): Promise<RunScraperResult> {
	// 6. Run scrape
	const result = await scraper.scrape(meetingsPageUrl, scraperConfig);
	// 7. Process each meeting
	const { meetingsCreated, meetingsSkipped, meetingsFailed } =
		await processScrapedMeetings(ctx, {
			municipalityId,
			jobId,
			contentContext: { scraper, scraperConfig, meetingsPageUrl },
			meetings: result.meetings,
		});
	// 8. Determine final status
	const hasErrors = result.errors.length > 0 || meetingsFailed > 0;
	const hasSuccesses = meetingsCreated > 0;
	const finalStatus = hasErrors
		? hasSuccesses
			? "partial"
			: "failed"
		: "completed";
	// 9. Update job results
	await ctx.call(internal.functions.scrapers.mutations.updateScrapeJobStatus, {
		jobId,
		status: finalStatus,
		completedAt: Date.now(),
		meetingsFound: result.stats.found,
		meetingsCreated,
		meetingsSkipped,
		meetingsFailed,
		errors: result.errors.map((e: ScraperError) => ({
			message: e.message,
			url: e.url,
			timestamp: e.timestamp,
		})),
	});
	// 10. Update municipality status
	const municipalityStatus =
		finalStatus === "completed" ? "success" : finalStatus;
	await ctx.call(
		internal.functions.scrapers.mutations.updateMunicipalityScrapeStatus,
		{
			municipalityId: municipalityId,
			status: municipalityStatus as "success" | "failed" | "partial",
			error: result.errors.length > 0 ? result.errors[0].message : undefined,
		},
	);
	return {
		success: finalStatus !== "failed",
		...(finalStatus === "failed"
			? {
					error:
						result.errors[0]?.message ??
						"Every discovered meeting failed processing",
				}
			: {}),
		jobId,
		stats: {
			found: result.stats.found,
			created: meetingsCreated,
			skipped: meetingsSkipped,
			failed: meetingsFailed,
		},
	};
}

export function scraperConfigFromMunicipality(
	municipality: Doc<"municipalities"> | null | undefined,
): ScraperConfig | undefined {
	if (!municipality?.scrapeConfig) return undefined;
	return {
		meetingListSelector: municipality.scrapeConfig.meetingListSelector,
		meetingLinkSelector: municipality.scrapeConfig.meetingLinkSelector,
		dateSelector: municipality.scrapeConfig.dateSelector,
		dateFormat: municipality.scrapeConfig.dateFormat,
		contentSelector: municipality.scrapeConfig.contentSelector,
		frequencyHours: municipality.scrapeConfig.frequencyHours,
	};
}
export function scraperErrorFromException(
	error: unknown,
	url: string,
): ScraperError {
	return {
		message: error instanceof Error ? error.message : "Unknown scraper error",
		url,
		code: "unknown",
		timestamp: Date.now(),
	};
}
