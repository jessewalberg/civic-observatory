import { ORIGIN, SITE_NAME } from "../src/lib/site";
import type { BuiltWorker } from "./built-worker";
import { type BundleFile, commit, type Document, read, slug } from "./harness";

export interface PagesChecks {
	expect: (condition: boolean, message: string) => void;
	must: (condition: boolean, message: string) => void;
}

export const RETIRED = [
	"/explore",
	"/explore/coventry-ct",
	"/pricing",
	"/search",
	"/search?q=housing",
	"/topics",
	"/topics/housing",
	"/meeting/a-meeting",
	"/dashboard",
	"/dashboard/subscriptions",
	"/admin",
	"/admin/users",
	"/sign-in",
	"/sign-in/factor-one?redirect_url=%2Fdashboard",
	"/sign-up",
	"/sign-up/verify",
	"/reset-password",
	"/reset-password?token=a-secret-of-somebody",
	"/Pricing",
];

export const HEADERS: [string, RegExp][] = [
	["strict-transport-security", /^max-age=31536000; includeSubDomains$/],
	["x-content-type-options", /^nosniff$/],
	["x-frame-options", /^DENY$/],
	["referrer-policy", /^strict-origin-when-cross-origin$/],
	["permissions-policy", /camera=\(\)/],
	["cache-control", /^public, max-age=0, must-revalidate, no-transform$/],
	["x-request-id", /^[0-9a-f-]{36}$/],
];

const BANNED: [string, RegExp][] = [
	["an emoji", /\p{Extended_Pictographic}/u],
	["Clerk or Convex", /\b(?:Clerk|Convex)\b/],
	["urgency", /\bhurry\b|\bact now\b|limited time/i],
	[
		"a made-up crowd",
		/\b\d+\+? (?:subscribers|professionals|readers|customers)\b|trusted by/i,
	],
];

export function kinds(bundle: BundleFile): Record<string, string> {
	const paged = [...bundle.towns].sort(
		(a, b) =>
			bundle.items.filter(({ town }) => town === b).length -
			bundle.items.filter(({ town }) => town === a).length,
	)[0] as string;
	const blocked = bundle.sources.find(({ boards }) =>
		boards.every(({ status }) => status === "blocked"),
	)?.town as string;
	const odd =
		bundle.items.find(({ address }) => address === null) ?? bundle.items[0];
	const sourced = bundle.items.find(({ address_source }) => address_source);
	return {
		home: "/",
		second: "/?page=2",
		filtered: `/?town=${slug(paged)}&kind=decision`,
		upcoming: "/?upcoming=1",
		nothing: `/?town=${slug(blocked)}`,
		item: `/item/${bundle.items[0]?.id}`,
		oddItem: `/item/${odd?.id}`,
		sourcedItem: `/item/${sourced?.id}`,
		town: `/town/${slug(paged)}`,
		townSecond: `/town/${slug(paged)}?page=2`,
		notCollected: `/town/${slug(blocked)}`,
		method: "/method",
		privacy: "/privacy",
		terms: "/terms",
	};
}

function checkPageHead(
	path: string,
	page: Document,
	head: string,
	nonces: Set<string>,
	{ expect, must }: PagesChecks,
) {
	expect(page.status === 200 && page.headings === 1, `${path}: 200, one h1`);
	const description = page.meta.get("description") ?? "";
	must(
		page.title.endsWith(` | ${SITE_NAME}`) && page.title.length <= 180,
		`${path}: title "${page.title}"`,
	);
	must(
		description.length >= 40 && description.length <= 260,
		`${path}: description "${description}"`,
	);
	must(
		page.canonical.join() === `${ORIGIN}${path}` &&
			page.meta.get("og:url") === `${ORIGIN}${path}` &&
			page.meta.get("og:title") === page.title &&
			page.meta.get("og:description") === description,
		`${path}: canonical ${page.canonical.join()} and social tags`,
	);
	must(
		page.meta.get("commit") === head &&
			page.headers.get("x-commit-sha") === head,
		`${path}: the commit meta and x-commit-sha name HEAD`,
	);
	for (const [name, value] of HEADERS)
		must(
			value.test(page.headers.get(name) ?? ""),
			`${path}: ${name} is "${page.headers.get(name)}"`,
		);
	const policy = page.headers.get("content-security-policy") ?? "";
	const nonce = policy.match(/script-src 'self' 'nonce-([0-9a-f]{32})';/)?.[1];
	must(
		nonce !== undefined &&
			!nonces.has(nonce) &&
			policy.startsWith("default-src 'none';") &&
			!/unsafe|\*|https?:/.test(policy),
		`${path}: the policy admits this site's own files and a new nonce: ${policy}`,
	);
	nonces.add(nonce as string);
	const scripts = [...page.html.matchAll(/<script\b([^>]*)>/g)];
	must(
		scripts.every(([, attributes]) =>
			(attributes ?? "").includes(`nonce="${nonce}"`),
		),
		`${path}: every script has this answer's nonce`,
	);
	must(
		!/<[^>]+\son[a-z]+=|<style\b|\sstyle="/i.test(
			page.html.replace(/<script\b[\s\S]*?<\/script>/g, ""),
		),
		`${path}: no inline handler or style`,
	);
	must(
		!page.html.includes("set-cookie") && !page.headers.has("set-cookie"),
		`${path}: no cookie`,
	);
	must(
		!/application\/ld\+json|itemscope/.test(page.html),
		`${path}: no structured data`,
	);
	for (const [what, pattern] of BANNED)
		must(!pattern.test(`${page.title} ${page.main}`), `${path}: ${what}`);
	must(
		Buffer.byteLength(page.html) < 120_000,
		`${path}: ${Buffer.byteLength(page.html)} bytes of HTML`,
	);
}

export async function heads(
	worker: BuiltWorker,
	paths: Record<string, string>,
	checks: PagesChecks,
) {
	const { expect } = checks;
	const head = commit();
	const documents = new Map<string, Document>();
	const nonces = new Set<string>();
	for (const path of Object.values(paths)) {
		const page = await read(worker, path);
		documents.set(path, page);
		checkPageHead(path, page, head, nonces, checks);
	}
	expect(
		true,
		`${documents.size} pages: title, description, canonical, marker, headers, a policy with a new nonce each, no inline style, no cookie, under 120,000 bytes`,
	);
	const titles = [...documents.values()].map(({ title }) => title);
	expect(new Set(titles).size === titles.length, "every title is its own");
	const robots = (path: string) => documents.get(path)?.meta.get("robots");
	expect(
		robots(paths.filtered as string) === "noindex, follow" &&
			robots(paths.upcoming as string) === "noindex, follow" &&
			robots("/") === undefined &&
			robots("/?page=2") === undefined,
		"a filtered list says noindex, follow; the docket's own pages do not",
	);
	const nothing = documents.get(paths.nothing as string);
	expect(
		nothing?.main.includes("No items match.") === true,
		"a list with nothing in it says so",
	);
	for (const method of ["HEAD", "POST"]) {
		const answer = await worker.send("/method", { method });
		expect(answer.status < 500, `${method} /method answers ${answer.status}`);
	}
	return documents;
}

export async function pagination(
	worker: BuiltWorker,
	bundle: BundleFile,
	townPath: string,
	{ expect, must }: PagesChecks,
) {
	const head = commit();
	for (const path of ["/", townPath]) {
		const total =
			path === "/"
				? bundle.items.length
				: bundle.items.filter((item) => `/town/${slug(item.town)}` === path)
						.length;
		const last = Math.ceil(total / 25);
		const end = await read(worker, `${path}?page=${last}`);
		expect(
			end.status === 200 && end.entries.length === total - (last - 1) * 25,
			`${path} ends on page ${last} with the remaining items`,
		);
		for (const value of [
			last + 1,
			10000,
			10001,
			"9".repeat(40),
			1,
			0,
			-1,
			"",
			"02",
			"2.0",
			"2e0",
			"two",
			"abc",
			"2&page=3",
			"%222%22",
			"null",
		]) {
			const page = await read(worker, `${path}?page=${value}`);
			const titleCount = (page.html.match(/<title\b/gi) ?? []).length;
			must(
				page.status === 404 &&
					!page.entries.length &&
					page.main.includes("Page not found") &&
					page.references.includes("/") &&
					titleCount === 1 &&
					page.title === `Page not found | ${SITE_NAME}` &&
					page.meta.get("robots") === "noindex" &&
					page.meta.get("commit") === head &&
					page.headers.get("x-commit-sha") === head,
				`${path}?page=${value} must return docket 404 page, got ${page.status}, title="${page.title}" (${titleCount}), robots="${page.meta.get("robots") ?? ""}"`,
			);
			for (const [name, pattern] of HEADERS)
				must(
					pattern.test(page.headers.get(name) ?? ""),
					`${path}?page=${value}: ${name} is "${page.headers.get(name)}"`,
				);
		}
		const headRes = await worker.send(`${path}?page=10001`, { method: "HEAD" });
		must(
			headRes.status === 404 && (await headRes.text()) === "",
			`HEAD ${path}?page=10001 answers 404 with empty body`,
		);
		for (const [name, pattern] of HEADERS)
			must(
				pattern.test(headRes.headers.get(name) ?? ""),
				`HEAD ${path}?page=10001: ${name} is "${headRes.headers.get(name)}"`,
			);
		expect(
			true,
			`${path} rejects malformed and out-of-range pages with the docket 404 page and headers`,
		);
	}
}

async function checkRetiredAndMissing(
	worker: BuiltWorker,
	head: string,
	{ expect, must }: PagesChecks,
) {
	for (const path of RETIRED) {
		const page = await read(worker, path);
		must(
			page.status === 410 &&
				!page.headers.has("location") &&
				page.main.includes("This page is gone") &&
				page.references.includes("/") &&
				page.meta.get("robots") === "noindex" &&
				page.meta.get("commit") === head &&
				!page.html
					.replace(/<script\b[\s\S]*?<\/script>/g, "")
					.includes("a-secret-of-somebody"),
			`${path} answers ${page.status}, a plain page`,
		);
		for (const [name, value] of HEADERS)
			must(value.test(page.headers.get(name) ?? ""), `${path}: ${name}`);
	}
	expect(
		true,
		`${RETIRED.length} paths of the old app answer 410 with a plain page`,
	);
	for (const method of ["POST", "HEAD", "PUT"])
		must(
			(await worker.send("/sign-in", { method })).status === 410,
			`${method} /sign-in answers 410`,
		);
	const slash = await worker.send("/pricing/");
	expect(
		slash.status === 307 && slash.headers.get("location") === "/pricing",
		"/pricing/ redirects to /pricing",
	);
}

export async function otherAnswers(worker: BuiltWorker, checks: PagesChecks) {
	const { expect, must } = checks;
	const head = commit();
	await checkRetiredAndMissing(worker, head, checks);
	for (const path of [
		"/no-such-page",
		"/?page=999",
		"/item/no-such-item",
		"/town/no-such-town",
		"/?town=no-such-town",
		"/exploration",
		"/item",
		"/town",
		"/item/x/y",
		"/api/no-such",
	]) {
		const page = await read(worker, path);
		const titleCount = (page.html.match(/<title\b/gi) ?? []).length;
		must(
			page.status === 404 &&
				page.main.includes("Page not found") &&
				titleCount === 1 &&
				page.title === `Page not found | ${SITE_NAME}` &&
				page.meta.get("robots") === "noindex",
			`${path} answers ${page.status}, title="${page.title}" (${titleCount}), robots="${page.meta.get("robots") ?? ""}"`,
		);
		for (const [name, value] of HEADERS)
			must(
				value.test(page.headers.get(name) ?? ""),
				`${path}: ${name} is "${page.headers.get(name)}"`,
			);
	}
	expect(
		true,
		"every 404 (unknown path, page past the last, unknown item, unknown town) answers 404 with its own title and noindex",
	);
	const health = await worker.send("/api/health");
	const body = (await health.json()) as Record<string, unknown>;
	expect(
		health.status === 200 &&
			health.headers.get("cache-control") === "no-store" &&
			Object.keys(body).sort().join() === "commit,database,docket,signup" &&
			Object.keys(body.docket as object).join() ===
				"release,generatedAt,items,towns" &&
			body.database === "reachable" &&
			body.commit === head,
		"/api/health states the commit, the database, the release by its counts and the sign-up, and nothing else",
	);
}

export async function references(
	worker: BuiltWorker,
	documents: Map<string, Document>,
	{ expect, must }: PagesChecks,
) {
	const targets = new Set<string>();
	const outside = new Set<string>();
	for (const [path, page] of documents)
		for (const reference of page.references) {
			const url = new URL(reference, `${ORIGIN}${path}`);
			if (url.protocol === "mailto:") {
				must(
					url.pathname === "hello@civicobservatory.com",
					`${path}: mail to ${url.pathname}`,
				);
				continue;
			}
			if (url.origin !== ORIGIN) {
				must(url.protocol === "https:", `${path}: ${reference} is not https`);
				outside.add(url.host);
				continue;
			}
			if (url.hash && url.pathname === new URL(path, ORIGIN).pathname)
				must(
					page.ids.has(url.hash.slice(1)),
					`${path}: ${url.hash} is on the page`,
				);
			targets.add(`${url.pathname}${url.search}`);
		}
	for (const target of targets) {
		const answer = await worker.send(target);
		await answer.arrayBuffer();
		must(answer.status === 200, `${target} answers ${answer.status}`);
	}
	expect(
		true,
		`${targets.size} internal links and files resolve; ${outside.size} hosts are only linked`,
	);
	const loaded = [...documents.values()].flatMap(({ html }) =>
		[
			...html.matchAll(
				/<(?:script|img|link|iframe|source)\b[^>]*?(?:src|href)="([^"]+)"/g,
			),
		]
			.map((match) => match[1] as string)
			.filter(
				(url) =>
					/^https?:|^\/\//.test(url) &&
					!url.startsWith(`${ORIGIN}/`) &&
					url !== ORIGIN,
			),
	);
	expect(loaded.length === 0, "no page loads a file from another host");
}
