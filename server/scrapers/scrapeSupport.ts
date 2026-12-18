import type * as cheerio from "cheerio";
import type { AnyNode, Element } from "domhandler";
import { isElement } from "./genericDom";
import type { ScrapedMeeting, ScraperError, ScraperResult } from "./types";

export type ScrapeStats = ScraperResult["stats"];

/** Mutable accumulator shared by the per-page scrape helpers. */
export interface ScrapeAccumulator {
	meetings: ScrapedMeeting[];
	errors: ScraperError[];
	stats: ScrapeStats;
}

export function httpFailureResult(
	response: Response,
	url: string,
	stats: ScrapeStats,
): ScraperResult {
	return {
		success: false,
		meetings: [],
		errors: [
			{
				message: `HTTP ${response.status}: ${response.statusText}`,
				url,
				code: "network",
				timestamp: Date.now(),
			},
		],
		stats,
	};
}

/** Run `extract` over each matched element, recording outcomes in `acc`. */
export function collectMeetings(
	elements: cheerio.Cheerio<AnyNode>,
	extract: (node: Element) => ScrapedMeeting | null,
	url: string,
	acc: ScrapeAccumulator,
): void {
	const { meetings, errors, stats } = acc;
	elements.each((_, node) => {
		try {
			// Skip non-element nodes
			if (!isElement(node)) return;
			const meeting = extract(node);
			if (meeting) {
				meetings.push(meeting);
				stats.new++;
			} else {
				stats.skipped++;
			}
		} catch (error) {
			stats.failed++;
			errors.push({
				message:
					error instanceof Error ? error.message : "Failed to extract meeting",
				url,
				code: "parse",
				timestamp: Date.now(),
			});
		}
	});
}

/** Scrape the next page (when present) and merge its results into `acc`. */
export async function appendNextPage(
	nextPage: string,
	scrapePage: (url: string) => Promise<ScraperResult>,
	acc: ScrapeAccumulator,
): Promise<void> {
	const { meetings, errors, stats } = acc;
	try {
		const nextResult = await scrapePage(nextPage);
		meetings.push(...nextResult.meetings);
		errors.push(...nextResult.errors);
		stats.found += nextResult.stats.found;
		stats.new += nextResult.stats.new;
		stats.skipped += nextResult.stats.skipped;
		stats.failed += nextResult.stats.failed;
	} catch (error) {
		errors.push({
			message: `Pagination failed: ${error instanceof Error ? error.message : "Unknown error"}`,
			url: nextPage,
			code: "network",
			timestamp: Date.now(),
		});
	}
}
