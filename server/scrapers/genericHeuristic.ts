import * as cheerio from "cheerio";
import type { Element } from "domhandler";
import { cleanTitle, DATE_REGEX, isElement } from "./genericDom";
import type { ScrapedMeeting } from "./types";
import {
	hashContent,
	inferMeetingType,
	normalizeMeetingSourceUrl,
	parseDate,
	resolveUrl,
} from "./utils";

// ═══════════════════════════════════════════════════════════════
// HEURISTIC DETECTION - Find meetings by pattern matching
// ═══════════════════════════════════════════════════════════════
type $Doc = cheerio.CheerioAPI;

const DOCUMENT_LINK_SELECTOR =
	'a[href*=".pdf"], a[href*="agenda"], a[href*="minutes"]';
const CONTAINER_DOCUMENT_LINK_SELECTOR =
	'a[href*=".pdf"], a[href*="agenda"], a[href*="minutes"], a[href*="download"]';

function lastDocumentUrl(
	$content: $Doc,
	$el: cheerio.Cheerio<Element>,
	selector: string,
	baseUrl: string,
): string | undefined {
	let documentUrl: string | undefined;
	$el.find(selector).each((_, a) => {
		const href = $content(a).attr("href");
		if (href) documentUrl = resolveUrl(baseUrl, href);
	});
	return documentUrl;
}

function meetingWithDocument(
	title: string,
	meetingDate: number,
	sourceUrl: string,
	documentUrl: string | undefined,
): ScrapedMeeting {
	return {
		title: cleanTitle(title),
		meetingDate,
		meetingType: inferMeetingType(title),
		sourceUrl,
		documentUrl,
		contentHash: hashContent(
			`${title}-${meetingDate}-${normalizeMeetingSourceUrl(documentUrl ?? sourceUrl)}`,
		),
	};
}

function tableRowTitle(
	$row: cheerio.Cheerio<Element>,
	link: cheerio.Cheerio<Element>,
): string {
	// Get title: first link text, or first cell text
	let title = link.text().trim();
	if (!title || title.length < 3) {
		title = $row.find("td").first().text().trim();
	}
	if (!title || title.length < 3) return "";
	// Clean the date out of the title if it's embedded
	title = title.replace(DATE_REGEX, "").trim();
	if (title.length < 3) {
		title = $row.find("td").eq(1).text().trim().replace(DATE_REGEX, "").trim();
	}
	return title;
}

function tableRowMeeting(
	$content: $Doc,
	row: Element,
	baseUrl: string,
): ScrapedMeeting | null {
	const $row = $content(row);
	const dateMatch = $row.text().match(DATE_REGEX);
	if (!dateMatch) return null;
	const meetingDate = parseDate(dateMatch[0]);
	if (!meetingDate) return null;
	const link = $row.find("a").first();
	const title = tableRowTitle($row, link);
	if (!title || title.length < 3) return null;
	const documentUrl = lastDocumentUrl(
		$content,
		$row,
		DOCUMENT_LINK_SELECTOR,
		baseUrl,
	);
	const href = link.attr("href");
	const sourceUrl = href ? resolveUrl(baseUrl, href) : baseUrl;
	return meetingWithDocument(title, meetingDate, sourceUrl, documentUrl);
}

// Strategy 1: Find tables where rows contain dates
function meetingsFromTables($content: $Doc, baseUrl: string): ScrapedMeeting[] {
	const meetings: ScrapedMeeting[] = [];
	$content("table").each((_, table) => {
		const rows = $content(table).find("tr");
		let rowsWithDates = 0;
		rows.each((__, row) => {
			if (DATE_REGEX.test($content(row).text())) rowsWithDates++;
		});
		// Need at least 3 rows with dates to consider it a meeting table
		if (rowsWithDates >= 3 && meetings.length === 0) {
			rows.each((__, row) => {
				if (!isElement(row)) return;
				const meeting = tableRowMeeting($content, row, baseUrl);
				if (meeting) meetings.push(meeting);
			});
		}
	});
	return meetings;
}

function listItemMeeting(
	$content: $Doc,
	li: Element,
	baseUrl: string,
): ScrapedMeeting | null {
	const $li = $content(li);
	const text = $li.text();
	const dateMatch = text.match(DATE_REGEX);
	if (!dateMatch) return null;
	const meetingDate = parseDate(dateMatch[0]);
	if (!meetingDate) return null;
	const link = $li.find("a").first();
	const title = link.text().trim() || text.replace(DATE_REGEX, "").trim();
	if (!title || title.length < 3) return null;
	const href = link.attr("href");
	const sourceUrl = href ? resolveUrl(baseUrl, href) : baseUrl;
	return {
		title: cleanTitle(title),
		meetingDate,
		meetingType: inferMeetingType(title),
		sourceUrl,
		contentHash: hashContent(
			`${title}-${meetingDate}-${normalizeMeetingSourceUrl(sourceUrl)}`,
		),
	};
}

// Strategy 2: Find lists where items contain links + dates
function meetingsFromLists($content: $Doc, baseUrl: string): ScrapedMeeting[] {
	const meetings: ScrapedMeeting[] = [];
	$content("ul, ol").each((_, list) => {
		const items = $content(list).find("li");
		let itemsWithDates = 0;
		items.each((__, li) => {
			const text = $content(li).text();
			if (DATE_REGEX.test(text) && $content(li).find("a").length > 0) {
				itemsWithDates++;
			}
		});
		if (itemsWithDates >= 2 && meetings.length === 0) {
			items.each((__, li) => {
				if (!isElement(li)) return;
				const meeting = listItemMeeting($content, li, baseUrl);
				if (meeting) meetings.push(meeting);
			});
		}
	});
	return meetings;
}

// Repeated div/article/section elements with dates + links
// Covers WordPress download managers, Drupal views, custom CMS layouts
const CONTAINER_SELECTORS = [
	".wpdm-download-link",
	".wpdm-package",
	".widgetItem",
	".views-row",
	".field-item",
	"article",
	".post",
	".entry",
	".item",
	".event",
	".meeting",
	".agenda",
	".calendar-item",
	".list-group-item",
];

function containerMeeting(
	$content: $Doc,
	el: Element,
	baseUrl: string,
): ScrapedMeeting | null {
	const $el = $content(el);
	const text = $el.text();
	const dateMatch = text.match(DATE_REGEX);
	if (!dateMatch) return null;
	const meetingDate = parseDate(dateMatch[0]);
	if (!meetingDate) return null;
	// Get title from heading, link, or strong element
	const link = $el.find("a").first();
	let title =
		$el.find("h1, h2, h3, h4, h5, h6, strong").first().text().trim() ||
		link.text().trim() ||
		text.replace(DATE_REGEX, "").trim().split("\n")[0]?.trim() ||
		"";
	// Clean date out of title
	title = title.replace(DATE_REGEX, "").trim();
	if (!title || title.length < 3) return null;
	const documentUrl = lastDocumentUrl(
		$content,
		$el,
		CONTAINER_DOCUMENT_LINK_SELECTOR,
		baseUrl,
	);
	const href = link.attr("href");
	const sourceUrl = href ? resolveUrl(baseUrl, href) : baseUrl;
	return meetingWithDocument(title, meetingDate, sourceUrl, documentUrl);
}

// Strategy 3: Find repeated div/article/section elements with dates + links
function meetingsFromContainers(
	$content: $Doc,
	baseUrl: string,
): ScrapedMeeting[] {
	const meetings: ScrapedMeeting[] = [];
	for (const containerSel of CONTAINER_SELECTORS) {
		const containers = $content(containerSel);
		if (containers.length < 2) continue;
		let containersWithDates = 0;
		containers.each((__, el) => {
			if (DATE_REGEX.test($content(el).text())) containersWithDates++;
		});
		if (containersWithDates >= 2 && meetings.length === 0) {
			containers.each((__, el) => {
				if (!isElement(el)) return;
				const meeting = containerMeeting($content, el, baseUrl);
				if (meeting) meetings.push(meeting);
			});
			if (meetings.length > 0) break;
		}
	}
	return meetings;
}

function isUtilityLinkText(lowerText: string): boolean {
	return (
		lowerText.includes("read more") ||
		lowerText.includes("click here") ||
		lowerText.includes("back to") ||
		lowerText.length < 5 ||
		lowerText.length > 200
	);
}

function linkMeeting(
	$content: $Doc,
	a: Element,
	baseUrl: string,
): ScrapedMeeting | null {
	const $a = $content(a);
	const href = $a.attr("href");
	if (!href || href === "#" || href.startsWith("javascript:")) return null;
	// Check link text and parent text for dates
	const linkText = $a.text().trim();
	const parentText = $a.parent().text().trim();
	const searchText = `${linkText} ${parentText}`;
	const dateMatch = searchText.match(DATE_REGEX);
	if (!dateMatch) return null;
	const meetingDate = parseDate(dateMatch[0]);
	if (!meetingDate) return null;
	// Filter out navigation/utility links
	if (isUtilityLinkText(linkText.toLowerCase())) return null;
	const title = linkText.replace(DATE_REGEX, "").trim();
	if (!title || title.length < 3) return null;
	return {
		title: cleanTitle(title),
		meetingDate,
		meetingType: inferMeetingType(title),
		sourceUrl: resolveUrl(baseUrl, href),
		contentHash: hashContent(
			`${title}-${meetingDate}-${normalizeMeetingSourceUrl(resolveUrl(baseUrl, href))}`,
		),
	};
}

// Strategy 4: Broadest fallback — find ANY links with dates in their text or nearby text
function meetingsFromLinks($content: $Doc, baseUrl: string): ScrapedMeeting[] {
	const allLinks = $content(
		"main a, #content a, .content a, article a, .page-content a",
	);
	const linkMeetings: ScrapedMeeting[] = [];
	allLinks.each((_, a) => {
		const meeting = linkMeeting($content, a, baseUrl);
		if (meeting) linkMeetings.push(meeting);
	});
	return linkMeetings;
}

/**
 * Heuristic: find meetings by looking for tables/lists with date-like content
 * within content areas (excluding nav, header, footer, aside)
 */
export function findMeetingsByHeuristic(
	$: cheerio.CheerioAPI,
	baseUrl: string,
): ScrapedMeeting[] {
	// Remove non-content elements to avoid false positives
	const $content = cheerio.load($.html() || "");
	$content(
		"header, footer, nav, aside, .sidebar, .menu, .navigation, #sidebar, #nav, #footer, #header",
	).remove();
	const strategies = [
		meetingsFromTables,
		meetingsFromLists,
		meetingsFromContainers,
	];
	for (const strategy of strategies) {
		const found = strategy($content, baseUrl);
		if (found.length > 0) return found;
	}
	const linkMeetings = meetingsFromLinks($content, baseUrl);
	// Only use link-based results if we found a reasonable number
	if (linkMeetings.length >= 3 && linkMeetings.length <= 200) {
		return linkMeetings;
	}
	return [];
}
