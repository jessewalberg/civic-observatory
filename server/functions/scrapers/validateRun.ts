import { internal } from "../../api";
import type { Doc, Id } from "../../model";
import type { ServiceContext } from "../../procedure";
import type {
	Platform,
	ScrapedMeeting,
	Scraper,
	ScraperError,
} from "../../scrapers/types";
import type { DuplicateValidationResult } from "../../scrapers/validation";
import {
	alternateSourceUrlsForMeeting,
	scraperConfigFromMunicipality,
	scraperErrorFromException,
} from "./scrapeRun";

export interface ValidationOutcome {
	scrapeSucceeded: boolean;
	meetings: ScrapedMeeting[];
	errors: ScraperError[];
	duplicateResults?: DuplicateValidationResult[];
}

interface ValidationInput {
	municipalityId?: Id<"municipalities">;
	municipality: Doc<"municipalities"> | null | undefined;
	sourceUrl: string;
	configuredPlatform?: Platform;
	detectedPlatform: Platform;
	scraper: Scraper | undefined;
}

function validationError(message: string, url?: string): ScraperError {
	return {
		message,
		...(url === undefined ? {} : { url }),
		code: "unknown",
		timestamp: Date.now(),
	};
}

function precheckErrors(input: ValidationInput): ScraperError[] | undefined {
	const { sourceUrl, configuredPlatform, scraper, detectedPlatform } = input;
	if (!sourceUrl) {
		return [validationError("No source URL provided for validation")];
	}
	if (configuredPlatform === "manual") {
		return [
			validationError(
				"Manual municipalities do not have automatic scrapers",
				sourceUrl,
			),
		];
	}
	if (!scraper) {
		return [
			validationError(
				`No scraper available for ${detectedPlatform}`,
				sourceUrl,
			),
		];
	}
	return undefined;
}

async function checkDuplicates(
	ctx: ServiceContext,
	municipalityId: Id<"municipalities">,
	meetings: ScrapedMeeting[],
): Promise<DuplicateValidationResult[]> {
	return await Promise.all(
		meetings.map(async (meeting) => {
			const sourceUrlForMeeting = meeting.sourceUrl;
			const alternateSourceUrls = alternateSourceUrlsForMeeting(meeting);
			const existing = await ctx.call(
				internal.functions.scrapers.queries.checkMeetingExists,
				{
					municipalityId,
					contentHash: meeting.contentHash,
					sourceUrl: sourceUrlForMeeting,
					alternateSourceUrls,
				},
			);
			return {
				exists: existing.exists,
				sourceUrl: sourceUrlForMeeting,
				contentHash: meeting.contentHash,
				reason: existing.reason,
			};
		}),
	);
}

export async function collectValidationOutcome(
	ctx: ServiceContext,
	input: ValidationInput,
): Promise<ValidationOutcome> {
	const early = precheckErrors(input);
	if (early) {
		return { scrapeSucceeded: false, meetings: [], errors: early };
	}
	const { scraper, sourceUrl, municipality, municipalityId } = input;
	let scrapeSucceeded = false;
	let meetings: ScrapedMeeting[] = [];
	let errors: ScraperError[] = [];
	try {
		const result = await (scraper as Scraper).scrape(
			sourceUrl,
			scraperConfigFromMunicipality(municipality),
		);
		scrapeSucceeded = result.success;
		meetings = result.meetings;
		errors = result.errors;
	} catch (error) {
		errors = [scraperErrorFromException(error, sourceUrl)];
	}
	const duplicateResults =
		municipalityId && meetings.length > 0
			? await checkDuplicates(ctx, municipalityId, meetings)
			: undefined;
	return { scrapeSucceeded, meetings, errors, duplicateResults };
}
