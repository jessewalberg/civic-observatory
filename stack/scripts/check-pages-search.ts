import {
	CALLER_CLASSES,
	PAGE_KINDS,
	REFERRER_BUCKETS,
} from "../src/lib/page-kind";
import { ORIGIN, SITE_NAME } from "../src/lib/site";
import type { BuiltWorker } from "./built-worker";
import { HEADERS, type PagesChecks } from "./check-pages-http";
import { type BundleFile, type Document, read, slug } from "./harness";

const h1Of = (html: string) =>
	html
		.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]
		?.replace(/<[^>]+>/g, "")
		.replace(/\s+/g, " ")
		.trim() ?? "";

const hasBoardTerms = (text: string) =>
	/planning/i.test(text) && /zoning/i.test(text) && /wetlands/i.test(text);

function checkSearchMetadata(
	paths: Record<string, string>,
	documents: Map<string, Document>,
	{ expect }: PagesChecks,
) {
	const home = documents.get("/") as Document;
	const homeH1 = h1Of(home.html);
	const homeDesc = home.meta.get("description") ?? "";
	expect(
		/\bCT\b/.test(home.title) &&
			hasBoardTerms(home.title) &&
			/\bCT\b/.test(homeH1) &&
			hasBoardTerms(homeH1) &&
			/\bCT\b/.test(homeDesc) &&
			/planning and zoning/i.test(homeDesc) &&
			/wetlands/i.test(homeDesc),
		"/: title, h1 and description carry CT, planning, zoning and wetlands",
	);

	for (const key of ["town", "notCollected"] as const) {
		const path = paths[key] as string;
		const doc = documents.get(path) as Document;
		const h1 = h1Of(doc.html);
		const desc = doc.meta.get("description") ?? "";
		expect(
			/, CT\b/.test(doc.title) &&
				hasBoardTerms(doc.title) &&
				/, CT\b/.test(h1) &&
				hasBoardTerms(h1) &&
				/, CT\b/.test(desc) &&
				/planning and zoning/i.test(desc) &&
				/wetlands/i.test(desc),
			`${path}: title, h1 and description carry CT, planning, zoning and wetlands`,
		);
	}

	const itemPath = paths.item as string;
	const itemDoc = documents.get(itemPath) as Document;
	const itemH1 = h1Of(itemDoc.html);
	const itemDesc = itemDoc.meta.get("description") ?? "";
	expect(
		/, CT:/.test(itemDoc.title) &&
			/, CT$/.test(itemH1) &&
			/, CT\b/.test(itemDesc),
		`${itemPath}: title, h1 and description carry CT`,
	);

	for (const [path, doc] of documents) {
		expect(
			!/\bweekly\b/i.test(doc.html),
			`${path}: promises no weekly cadence`,
		);
	}
}

function checkHomeLedeAndCta(
	bundle: BundleFile,
	paths: Record<string, string>,
	documents: Map<string, Document>,
	{ expect, must }: PagesChecks,
) {
	const home = documents.get("/") as Document;
	const lede =
		home.html
			.match(/<p class="lede">([\s\S]*?)<\/p>/i)?.[1]
			?.replace(/<[^>]+>/g, "")
			.replace(/\s+/g, " ")
			.trim() ?? "";
	const ledeHasAudience =
		/engineers/i.test(lede) &&
		/lawyers/i.test(lede) &&
		/builders/i.test(lede) &&
		/neighbors/i.test(lede);
	expect(
		!lede.startsWith("What land-use boards") &&
			!/Connecticut,\s+took up/.test(lede) &&
			/\bTolland County\b/.test(lede) &&
			/\bCT\b/.test(lede) &&
			hasBoardTerms(lede) &&
			/(?:words|quote)/i.test(lede) &&
			/agenda|minutes/i.test(lede) &&
			ledeHasAudience &&
			!/\bevery\b/i.test(lede),
		"/: lede is a full sentence stating what the docket is and who it is for",
	);
	const signUpHeading =
		home.html
			.match(
				/<section[^>]*class="sign-up"[^>]*>[\s\S]*?<h2[^>]*>([\s\S]*?)<\/h2>/i,
			)?.[1]
			?.replace(/<[^>]+>/g, "")
			.replace(/\s+/g, " ")
			.trim() ?? "";
	expect(
		home.ids.has("sign-up") &&
			signUpHeading.length > 0 &&
			signUpHeading !== "Sign up" &&
			/alerts/i.test(signUpHeading),
		`/: sign-up section has #sign-up anchor and clear CTA heading ("${signUpHeading}")`,
	);
	for (const key of [
		"town",
		"notCollected",
		"item",
		"oddItem",
		"sourcedItem",
	] as const) {
		const path = paths[key] as string;
		const doc = documents.get(path) as Document;
		must(
			doc.references.includes("/#sign-up") &&
				!doc.html.includes('name="email"'),
			`${path}: plain link to /#sign-up without a second form`,
		);
	}
	expect(
		true,
		"town and item pages each carry a plain link to /#sign-up with no second form",
	);

	const homeTownLinks = new Set(
		home.references.filter((ref) => /^\/town\/[a-z0-9-]+$/.test(ref)),
	);
	const expectedTowns = bundle.towns.map((town) => `/town/${slug(town)}`);
	const collectedTowns = bundle.sources
		.filter(({ boards }) => boards.some(({ status }) => status !== "blocked"))
		.map(({ town }) => `/town/${slug(town)}`);
	expect(
		collectedTowns.every((path) => homeTownLinks.has(path)) &&
			expectedTowns.every((path) => homeTownLinks.has(path)),
		`/: links all ${expectedTowns.length} town pages (${collectedTowns.length} collected)`,
	);
}

async function checkSitemapLastmod(
	worker: BuiltWorker,
	bundle: BundleFile,
	{ expect, must }: PagesChecks,
) {
	const smText = await (await worker.send("/sitemap.xml")).text();
	const urlEntries = [
		...smText.matchAll(
			/<url><loc>([^<]+)<\/loc>(?:<lastmod>(\d{4}-\d\d-\d\d)<\/lastmod>)?<\/url>/g,
		),
	];
	const releaseDay = bundle.generated_at.slice(0, 10);
	const collectedById = new Map(
		bundle.items.map((item) => [
			item.id,
			String(item.collected_at).slice(0, 10),
		]),
	);
	const totalExpected = 4 + bundle.towns.length + bundle.items.length;
	must(
		urlEntries.length === totalExpected,
		`/sitemap.xml has ${urlEntries.length} url entries, expected ${totalExpected}`,
	);
	for (const [, loc, lastmod] of urlEntries) {
		const path = (loc ?? "").slice(ORIGIN.length);
		const expectedDay = path.startsWith("/item/")
			? (collectedById.get(path.slice("/item/".length)) ?? releaseDay)
			: releaseDay;
		must(
			lastmod === expectedDay,
			`/sitemap.xml ${path}: lastmod is ${lastmod ?? "missing"}, expected ${expectedDay}`,
		);
	}
	expect(
		true,
		`/sitemap.xml carries truthful <lastmod> on all ${urlEntries.length} URLs`,
	);
}

async function checkAnalyticsBlobs(
	worker: BuiltWorker,
	bundle: BundleFile,
	paths: Record<string, string>,
	{ expect, must }: PagesChecks,
) {
	await worker.configure({
		bindings: { APP_ENV: "preview", LOCAL_TODAY: bundle.window.end },
		captureRecords: true,
	});
	const beforePoints = worker.dataPoints.length;
	const probes: {
		path: string;
		ua: string;
		referer?: string;
		expected: [string, string, string];
	}[] = [
		{
			path: "/",
			ua: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
			referer:
				"https://www.google.com/search?q=secret-query-never-logged-12345",
			expected: ["home", "browser", "search"],
		},
		{
			path: paths.town as string,
			ua: "Googlebot/2.1 (+http://www.google.com/bot.html)",
			expected: ["town", "bot", "none"],
		},
		{
			path: paths.item as string,
			ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15",
			referer: "https://along195.com/archive/private-path-999",
			expected: ["item", "browser", "along195"],
		},
		{
			path: "/method",
			ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Firefox/133.0",
			referer: `${ORIGIN}/town/secret-ref-path`,
			expected: ["method", "browser", "self"],
		},
	];
	const ids: string[] = [];
	for (const probe of probes) {
		const res = await worker.send(probe.path, {
			headers: {
				"User-Agent": probe.ua,
				...(probe.referer ? { Referer: probe.referer } : {}),
			},
		});
		await res.text();
		ids.push(res.headers.get("x-request-id") ?? "");
	}
	for (let tries = 0; tries < 40; tries++) {
		if (
			ids.every((id) =>
				worker.dataPoints.slice(beforePoints).some((p) => p.blobs?.[6] === id),
			)
		)
			break;
		await new Promise((resolve) => setTimeout(resolve, 50));
	}
	const captured = worker.dataPoints.slice(beforePoints);
	const allowedKinds = new Set<string>(["", ...PAGE_KINDS]);
	const allowedCallers = new Set<string>(CALLER_CLASSES);
	const allowedReferrers = new Set<string>(REFERRER_BUCKETS);
	for (const [at, probe] of probes.entries()) {
		const point = captured.find((p) => p.blobs?.[6] === ids[at]);
		must(
			point !== undefined &&
				point.blobs?.length === 10 &&
				point.blobs[7] === probe.expected[0] &&
				point.blobs[8] === probe.expected[1] &&
				point.blobs[9] === probe.expected[2],
			`REQUEST_RECORDS for ${probe.path}: got ${JSON.stringify(point?.blobs?.slice(7))}, expected ${JSON.stringify(probe.expected)}`,
		);
	}
	const serialized = JSON.stringify(captured);
	expect(
		captured.every(
			(p) =>
				allowedKinds.has(p.blobs?.[7] ?? "") &&
				allowedCallers.has(p.blobs?.[8] ?? "") &&
				allowedReferrers.has(p.blobs?.[9] ?? ""),
		) &&
			!/secret-query|private-path|secret-ref|Mozilla\/5\.0|Googlebot/i.test(
				serialized,
			),
		"REQUEST_RECORDS blobs 8-10 hold allowlisted pageKind, callerClass and referrerBucket only, with no UA, URL or host",
	);
	await worker.configure({
		bindings: { LOCAL_TODAY: bundle.window.end },
	});
}

export async function searchAndMeasurement(
	worker: BuiltWorker,
	bundle: BundleFile,
	paths: Record<string, string>,
	documents: Map<string, Document>,
	checks: PagesChecks,
) {
	checkSearchMetadata(paths, documents, checks);
	checkHomeLedeAndCta(bundle, paths, documents, checks);
	await checkSitemapLastmod(worker, bundle, checks);
	await checkAnalyticsBlobs(worker, bundle, paths, checks);
}

export async function broken(
	worker: BuiltWorker,
	paths: Record<string, string>,
	{ expect, must }: PagesChecks,
) {
	await worker.configure({ bindings: { APP_ENV: "preview" }, noData: true });
	for (const path of ["/", paths.item, paths.town, "/method"]) {
		const page = await read(worker, path as string);
		must(
			page.status === 503 &&
				page.headers.get("cache-control") === "no-store, no-transform" &&
				page.main.includes("This page could not be loaded") &&
				!/no such table|D1_ERROR|SQLITE|\bat .+\.js:\d+/i.test(page.html),
			`${path} without D1 answers ${page.status}: ${page.html.match(/.{60}(?:no such table|D1_ERROR|SQLITE).{60}/i)?.[0]}`,
		);
	}
	const health = await worker.send("/api/health");
	const said = (await health.json()) as Record<string, unknown>;
	must(
		health.status === 503 &&
			said.signup === "closed" &&
			said.database === "unreachable" &&
			said.docket === null,
		"/api/health without D1",
	);
	const sitemap = await worker.send("/sitemap.xml");
	must(
		sitemap.status >= 500 &&
			!/no such table|D1_ERROR/i.test(await sitemap.text()),
		`/sitemap.xml without D1 answers ${sitemap.status}`,
	);
	for (const path of ["/privacy", "/terms"])
		must((await read(worker, path)).status === 200, `${path} without D1`);
	for (const path of [
		"/?page=10001",
		"/?page=02",
		"/?page=abc",
		"/?page=2&page=3",
		`${paths.town}?page=10001`,
		`${paths.town}?page=02`,
		`${paths.town}?page=abc`,
		`${paths.town}?page=2&page=3`,
	]) {
		const page = await read(worker, path);
		const titleCount = (page.html.match(/<title\b/gi) ?? []).length;
		must(
			page.status === 404 &&
				page.main.includes("Page not found") &&
				titleCount === 1 &&
				page.title === `Page not found | ${SITE_NAME}` &&
				page.meta.get("robots") === "noindex",
			`${path} without D1 answers ${page.status}, title="${page.title}" (${titleCount})`,
		);
		for (const [name, pattern] of HEADERS)
			must(
				pattern.test(page.headers.get(name) ?? ""),
				`${path} without D1: ${name} is "${page.headers.get(name)}"`,
			);
	}
	expect(
		true,
		"bad page numbers answer with the docket 404 page and headers without a database read",
	);
	expect(
		true,
		"when D1 cannot answer, a page answers 503, says that it could not be loaded and nothing of the inside, and so does health",
	);
}
