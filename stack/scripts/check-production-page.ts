import { readFileSync } from "node:fs";
import { ORIGIN } from "../src/lib/site";

export const file = (path: string) =>
	readFileSync(new URL(`../public/${path}`, import.meta.url), "utf8");

export const ITEM_PAGES = 10;
export const TOWN_PAGES = 3;
export const AT_ONCE = 4;

export const SECURITY_HEADERS: [string, RegExp][] = [
	["strict-transport-security", /^max-age=31536000; includeSubDomains$/],
	["x-content-type-options", /^nosniff$/],
	["x-frame-options", /^DENY$/],
	["referrer-policy", /^strict-origin-when-cross-origin$/],
	["permissions-policy", /^camera=\(\), microphone=\(\), geolocation=\(\)$/],
	[
		"content-security-policy",
		/^default-src 'none'; .*frame-ancestors 'none'; base-uri 'none'$/,
	],
];

export const VENDORS = /\b(?:clerk|convex|workos|authkit)\b/i;
export const VENDOR_CODE =
	/convex\.(?:cloud|site|dev)|workos|authkit|\/\/clerk\.|clerk\.accounts|@clerk\/|__clerk|clerk-js/i;

export interface SeenPage {
	commit: string[];
	robots: string[];
	canonical: string[];
	title: string;
	entries: number;
	towns: string[];
	notes: string[];
	quotes: number;
	inlineNonces: (string | null)[];
	assets: Set<string>;
	foreign: Set<string>;
	frame: string;
}

export async function politely<T>(all: T[], each: (one: T) => Promise<void>) {
	const queue = all.values();
	await Promise.all(
		Array.from({ length: AT_ONCE }, async () => {
			for (const one of queue) await each(one);
		}),
	);
}

function attachMetaHandlers(rewriter: HTMLRewriter, seen: SeenPage) {
	return rewriter
		.on('meta[name="commit"]', {
			element(element) {
				seen.commit.push(element.getAttribute("content") ?? "");
			},
		})
		.on('meta[name="robots"]', {
			element(element) {
				seen.robots.push(element.getAttribute("content") ?? "");
			},
		})
		.on('link[rel="canonical"]', {
			element(element) {
				const href = element.getAttribute("href") ?? "";
				seen.canonical.push(href.replaceAll("&amp;", "&"));
			},
		})
		.on("h1", {
			text(chunk) {
				seen.title += chunk.text;
			},
		})
		.on(".entry h3 a", {
			element() {
				seen.entries += 1;
			},
		})
		.on(".entry .when a", {
			element(element) {
				seen.towns.push(element.getAttribute("href") ?? "");
			},
		})
		.on("main p.note", {
			element() {
				seen.notes.push("");
			},
			text(chunk) {
				seen.notes[seen.notes.length - 1] += chunk.text;
			},
		})
		.on("blockquote", {
			element() {
				seen.quotes += 1;
			},
		});
}

function attachAssetHandlers(rewriter: HTMLRewriter, seen: SeenPage) {
	let inside = 0;
	return rewriter
		.on("main, script, head", {
			element(element) {
				inside += 1;
				element.onEndTag(() => {
					inside -= 1;
				});
			},
		})
		.on("body *", {
			element(element) {
				if (inside === 0)
					seen.frame += ` ${element.getAttribute("href") ?? ""} ${element.getAttribute("class") ?? ""} `;
			},
			text(chunk) {
				if (inside === 0) seen.frame += chunk.text;
			},
		})
		.on("script", {
			element(element) {
				if (!element.getAttribute("src"))
					seen.inlineNonces.push(element.getAttribute("nonce"));
			},
		})
		.on("script[src], link[href], img[src], iframe[src]", {
			element(element) {
				const reference =
					element.getAttribute("src") ?? element.getAttribute("href") ?? "";
				const origin = URL.canParse(reference, ORIGIN)
					? new URL(reference, ORIGIN).origin
					: "none";
				if (reference.startsWith("/assets/")) seen.assets.add(reference);
				else if (origin !== ORIGIN) seen.foreign.add(reference);
			},
		});
}

export async function page(html: string): Promise<SeenPage> {
	const seen: SeenPage = {
		commit: [],
		robots: [],
		canonical: [],
		title: "",
		entries: 0,
		towns: [],
		notes: [],
		quotes: 0,
		inlineNonces: [],
		assets: new Set<string>(),
		foreign: new Set<string>(),
		frame: "",
	};
	const rewriter = attachAssetHandlers(
		attachMetaHandlers(new HTMLRewriter(), seen),
		seen,
	);
	await rewriter.transform(new Response(html)).text();
	return seen;
}

export const listed = (sitemap: string) =>
	[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url ?? "");

export const spaced = (all: string[], count: number) =>
	Array.from({ length: Math.min(count, all.length) }, (_, i) =>
		String(all[Math.floor((i * all.length) / count)]),
	);

export function staticHeaders(path: string): [string, string][] {
	const found = new Map<string, string>();
	let applies = false;
	for (const line of file("_headers").split("\n")) {
		if (line.startsWith("#") || !line.trim()) continue;
		if (!line.startsWith(" ")) {
			const [before = "", after] = line.trim().split("*");
			applies = after === undefined ? path === before : path.startsWith(before);
		} else if (applies) {
			const at = line.indexOf(":");
			found.set(
				line.slice(0, at).trim().toLowerCase(),
				line.slice(at + 1).trim(),
			);
		}
	}
	return [...found];
}
