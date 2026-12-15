// What kind of page an address is, plus coarse caller and referrer buckets, for
// the counts and request records. None names an item, town, filter, URL, host,
// user-agent string or visitor.
export const PAGE_KINDS = [
	"home",
	"list",
	"item",
	"town",
	"method",
	"privacy",
	"terms",
] as const;
export type PageKind = (typeof PAGE_KINDS)[number];

export function pageKind(url: URL): PageKind | undefined {
	const path = url.pathname.toLowerCase();
	if (path === "/") return url.search ? "list" : "home";
	if (path.startsWith("/item/")) return "item";
	if (path.startsWith("/town/")) return "town";
	return path === "/method"
		? "method"
		: path === "/privacy"
			? "privacy"
			: path === "/terms"
				? "terms"
				: undefined;
}

export const CALLER_CLASSES = ["bot", "browser"] as const;
export type CallerClass = (typeof CALLER_CLASSES)[number];

const BOT_AGENT =
	/(?:bot|crawl|crawler|spider|slurp|archiver|fetcher|lighthouse|pagespeed|bingpreview|linkpreview|scraper|monitor|checker|validator|webhook)\b|\b(?:headless|curl|wget|httpie|python|requests|urllib|httpx|aiohttp|go-http-client|java|libwww|axios|node-fetch|undici|bun|node|playwright|puppeteer|selenium|postman|insomnia|facebookexternalhit|whatsapp|duckduckgo|yandex|baidu|anthropic|openai|perplexity|civic-observatory-release-check)\b/i;

/** Coarse caller class from User-Agent alone; the header itself is never kept. */
export function callerClass(userAgent: string | null): CallerClass {
	const value = (userAgent ?? "").trim();
	if (!value) return "bot";
	return BOT_AGENT.test(value) ? "bot" : "browser";
}

export const REFERRER_BUCKETS = [
	"none",
	"self",
	"search",
	"along195",
	"other",
] as const;
export type ReferrerBucket = (typeof REFERRER_BUCKETS)[number];

const SEARCH_HOST =
	/(?:^|\.)(?:google\.(?:com|[a-z]{2}|co\.[a-z]{2}|com\.[a-z]{2})|bing\.com|duckduckgo\.com|yahoo\.com|ecosia\.org|search\.brave\.com|kagi\.com|startpage\.com|qwant\.com|yandex\.(?:com|ru)|baidu\.com)$/;

/** Coarse referrer bucket from Referer hostname alone; never keeps URL or host. */
export function referrerBucket(
	referer: string | null,
	siteHost: string,
): ReferrerBucket {
	const value = (referer ?? "").trim();
	if (!value) return "none";
	let host: string;
	try {
		const url = new URL(value);
		if (url.protocol !== "http:" && url.protocol !== "https:") return "other";
		host = url.hostname.toLowerCase();
	} catch {
		return "other";
	}
	const own = siteHost.toLowerCase();
	if (host === own || host.endsWith(`.${own}`)) return "self";
	if (host === "along195.com" || host.endsWith(".along195.com"))
		return "along195";
	if (SEARCH_HOST.test(host)) return "search";
	return "other";
}
