import { FUNCTIONS, OLD_FUNCTIONS, ORIGIN } from "../src/lib/site";
import {
	at,
	type Breaks,
	docket,
	forBrowsers,
	HEAD,
	HOST,
	header,
	LEAST,
	PROSE,
	type Reply,
	status,
	text,
} from "./check-release-harness";

export const ITEM = /^\/item\/(?!no-such)/;
export const TOWN = /^\/town\//;
export const SCRIPT = /^\/assets\/.*\.js$/;
export const STYLE = /^\/assets\/.*\.css$/;
export const CALL = new RegExp(`^${FUNCTIONS}/`);
export const OLD_CALL = new RegExp(`^${OLD_FUNCTIONS}`);

export const LABYRINTH = `<a href="https://${HOST}/cdn-cgi/content?id=RtD_Gmo61GrcQNadHnOsIsJ4agDkyay3Gl3LtF8gp0U-1795617261.3481553-1.2.1.1-oVy73d_ixj02IVMd3cEvPWejX0ysnb1dYJE5ADbLCYphXnL6VXEZ5mezxxtc7DLw" aria-hidden="true" rel="nofollow noopener" style="display: none !important; visibility: hidden !important"></a>`;
export const linked = (link: string): Breaks =>
	at("/terms", text("</body>", `${link}</body>`));
export const emptied = (reply: Reply) => ({
	body: reply.body
		.toString("utf8")
		.replace(
			/<ul class="entries">[\s\S]*?<\/ul>(?=<nav class="pages"|<\/section>)/,
			'<ul class="entries"></ul>',
		)
		.replace(
			/<p class="note">Items [\s\S]*?<\/p>/,
			'<p class="note">No items match. <a href="/#docket">Show every item</a></p>',
		),
});

export type RedEntry = [string, string, Breaks, Record<string, string>?];

function buildHealthRed(
	items: number,
	towns: number,
	same: Breaks,
): RedEntry[] {
	return [
		[
			"another commit answers",
			"never answered",
			at("/api/health", header("x-commit-sha", "1".repeat(40))),
		],
		[
			"the health report names another commit",
			"/api/health: it reports another commit",
			at("/api/health", text(HEAD, "4".repeat(40))),
		],
		[
			"D1 does not answer",
			"/api/health answered 503",
			at("/api/health", status(503)),
		],
		[
			"the database is not migrated",
			"the database is unreachable",
			at("/api/health", text('"reachable"', '"unreachable"')),
		],
		[
			"the health report is kept",
			"/api/health: cache-control is missing",
			at("/api/health", header("cache-control")),
		],
		["no release is loaded", "no release is loaded", docket(null)],
		[
			"a release is no number",
			"no release is loaded",
			docket({ release: "one" }),
		],
		[
			"the release has 299 items",
			`has 299 items, fewer than ${LEAST}`,
			docket({ items: 299 }),
			{},
		],
		[
			"another release than the one the wait saw answers",
			"not the one the wait saw (release 1,",
			docket({ release: 2 }),
		],
		[
			"the release has one item more than the wait saw",
			`not the one the wait saw (release 1, ${items} items)`,
			docket({ items: items + 1 }),
		],
		[
			"the release has another number of towns",
			"not the one the wait saw",
			docket({ towns: towns + 1 }),
		],
		[
			"sign-up is open at the cutover",
			"sign-up is open",
			at("/api/health", text('"signup":"closed"', '"signup":"open"')),
		],
		[
			"sign-up has no state",
			"sign-up is unstated",
			at("/api/health", text('"signup":"closed"', '"other":0')),
		],
		[
			"what the wait saw is unreadable",
			"EXPECT_DOCKET is unreadable",
			same,
			{ EXPECT_DOCKET: PROSE },
		],
		[
			"the health report is somebody else's words",
			"/api/health: it reports another commit",
			at("/api/health", () => ({
				body: JSON.stringify({
					commit: PROSE,
					database: PROSE,
					signup: PROSE,
					docket: { release: PROSE, items: PROSE, towns: PROSE },
				}),
			})),
		],
	];
}

function buildItemAndListRed(): RedEntry[] {
	return [
		["an item's page fails", "answered 500", at(ITEM, status(500))],
		[
			"an item has no quote",
			"shows no item",
			at(ITEM, text(/<blockquote[\s\S]*?<\/blockquote>/, "")),
		],
		[
			"an item has an empty heading",
			"shows no item",
			at(ITEM, text(/(<h1[^>]*>)[\s\S]*?(<\/h1>)/, "$1$2")),
		],
		[
			"a town has an empty heading",
			"shows no town",
			at(TOWN, text(/(<h1[^>]*>)[\s\S]*?(<\/h1>)/, "$1$2")),
		],
		[
			"the front page lists nothing",
			"/: does not list the items of the release",
			at("/", text('class="entry', 'class="other')),
		],
		[
			"the front page says that nothing matches",
			"/: does not list the items of the release",
			at("/", emptied),
		],
	];
}

function buildFilterRed(items: number, ofKind: number): RedEntry[] {
	return [
		[
			"a kind that has items shows nothing",
			`the lists of every kind hold ${items - ofKind} items in all, not ${items}`,
			at("/?kind=application", emptied),
		],
		[
			"a board that has items shows nothing",
			"the lists of every board hold",
			at("/?board=planning_zoning", emptied),
		],
		[
			"a town that has items shows nothing",
			"the lists of every town hold",
			at("/?town=aldermoor", emptied),
		],
		[
			"every filter shows nothing",
			"the lists of every kind hold 0 items in all",
			at(/^\/\?(?:kind|board|town)=/, emptied),
		],
		[
			"the list of a board says that it holds every item",
			"the lists of every board hold",
			at(
				"/?board=planning_zoning",
				text(
					/(Items (?:<!-- -->)?1(?:<!-- -->)? to (?:<!-- -->)?\d+(?:<!-- -->)? of (?:<!-- -->)?)\d+/,
					`$1${items}`,
				),
			),
		],
		[
			"a kind's list shows half of what it says",
			"the list of kind application shows neither items nor that there are none",
			at(
				"/?kind=application",
				text(/<li class="entry">/, '<li class="other">'),
			),
		],
		[
			"a list's entries are there and its count is not",
			"the list of kind hearing shows neither items nor that there are none",
			at("/?kind=hearing", text(/<p class="note">Items [\s\S]*?<\/p>/, "")),
		],
		[
			"a list that shows items says that there are none",
			"the list of kind hearing shows neither items nor that there are none",
			at(
				"/?kind=hearing",
				text(/(<p class="note">)(Items )/, "$1No items match.</p>$1$2"),
			),
		],
		[
			"an empty list does not say so",
			"shows neither items nor that there are none",
			at(/^\/\?town=/, text("No items match.", "")),
		],
		[
			"a town's list shows another town's items",
			"shows an item of another town",
			at(
				"/?town=aldermoor",
				text('href="/town/aldermoor"', 'href="/town/brackenfield"'),
			),
		],
		[
			"a filtered list fails",
			"the list of kind notice answered 500",
			at("/?kind=notice", status(500)),
		],
		[
			"a filtered list is another commit's",
			"the list of board wetlands: x-commit-sha is another commit",
			at("/?board=wetlands", header("x-commit-sha", "8".repeat(40))),
		],
		[
			"a filtered list may be indexed",
			"its robots meta is not as it must be",
			at(/^\/\?kind=/, text('content="noindex, follow"', 'content=""')),
		],
	];
}

function buildPageMetaRed(): RedEntry[] {
	return [
		[
			"a fixed page fails",
			"/privacy answered 500",
			at("/privacy", status(500)),
		],
		[
			"a page is not HTML",
			"/method: not HTML",
			at("/method", header("content-type", "text/plain")),
		],
		[
			"a page names another commit in its meta tag",
			'<meta name="commit"> is another commit',
			at("/terms", text(`content="${HEAD}"`, `content="${PROSE}"`)),
		],
		[
			"/ has no commit meta tag",
			'/: <meta name="commit"> is no commit',
			at("/", text('name="commit"', 'name="other"')),
		],
		[
			"a town does not name its commit in a header",
			"town page 1 of 3: x-commit-sha is no commit",
			at(TOWN, header("x-commit-sha")),
		],
		[
			"a page's canonical is another site",
			"its canonical address is not its own",
			at(
				ITEM,
				text(
					`rel="canonical" href="${ORIGIN}`,
					'rel="canonical" href="https://vrooplex.example',
				),
			),
		],
		[
			"an item must not be indexed",
			"its robots meta is not as it must be",
			at(ITEM, text("<head>", `<head><meta name="robots" content="${PROSE}">`)),
		],
		[
			"/ must not be indexed",
			"/: x-robots-tag is another value",
			at("/", header("x-robots-tag", `noindex ${PROSE}`)),
		],
		[
			"an old address answers 200",
			"/pricing answered 200",
			at("/pricing", status(200)),
		],
		[
			"an old address is a 404",
			"/sign-in answered 404",
			at("/sign-in", status(404)),
		],
		[
			"an unknown path answers 200",
			"/no-such-page answered 200",
			at("/no-such-page", status(200)),
		],
		[
			"an unknown item answers 200",
			"/item/no-such-item-01 answered 200",
			at("/item/no-such-item-01", status(200)),
		],
		[
			"robots.txt disallows everything",
			"/robots.txt is not the public policy",
			at("/robots.txt", () => ({ body: "User-agent: *\nDisallow: /\n" })),
		],
		[
			"robots.txt has one byte more",
			"/robots.txt is not the public policy",
			at("/robots.txt", text(/$/, "\n")),
		],
	];
}

function buildSitemapRed(
	items: number,
	smallAt: number,
	oneHead: (code: number) => Breaks,
): RedEntry[] {
	return [
		[
			"the sitemap is missing",
			"/sitemap.xml answered 404",
			at("/sitemap.xml", () => ({ status: 404, body: "" })),
		],
		[
			"the sitemap is not XML",
			"/sitemap.xml answered 200, or is not XML",
			at("/sitemap.xml", header("content-type", "text/html")),
		],
		[
			"the sitemap misses one item",
			`${items - 1} of them items`,
			at(
				"/sitemap.xml",
				text(
					/ {2}<url><loc>[^<]*\/item\/[^<]*<\/loc>(?:<lastmod>[^<]*<\/lastmod>)?<\/url>\n/,
					"",
				),
			),
		],
		[
			"the sitemap lists an item twice",
			`${items + 1} of them items`,
			at(
				"/sitemap.xml",
				text(
					/( {2}<url><loc>[^<]*\/item\/[^<]*<\/loc>(?:<lastmod>[^<]*<\/lastmod>)?<\/url>\n)/,
					"$1$1",
				),
			),
		],
		[
			"the sitemap misses a fixed page",
			"/sitemap.xml lists",
			at("/sitemap.xml", text(`${ORIGIN}/terms<`, `${ORIGIN}/method<`)),
		],
		[
			"the sitemap lists another host",
			"/sitemap.xml lists",
			at(
				"/sitemap.xml",
				text(`${ORIGIN}/terms`, "https://vrooplex.example/terms"),
			),
		],
		[
			"the sitemap is somebody else's words",
			"/sitemap.xml lists",
			at(
				"/sitemap.xml",
				text(`${ORIGIN}/terms`, `${ORIGIN}/${PROSE.replaceAll(" ", "-")}`),
			),
		],
		[
			"one page of the sitemap that is not read whole is gone",
			`page ${smallAt} of the sitemap answered 410`,
			oneHead(410),
		],
		[
			"one page of the sitemap that is not read whole fails",
			`page ${smallAt} of the sitemap answered 500`,
			oneHead(500),
		],
	];
}

function buildExternalScriptRed(): RedEntry[] {
	return [
		[
			"a page loads a script of somebody else",
			"/method: loads 1 files from elsewhere",
			at(
				"/method",
				text(
					"</body>",
					'<script src="https://vrooplex.example/a.js"></script></body>',
				),
			),
		],
		[
			"a page loads a file by an address without a scheme",
			"/method: loads 1 files from elsewhere",
			at(
				"/method",
				text(
					"</head>",
					'<link rel="stylesheet" href="//vrooplex.example/a.css"></head>',
				),
			),
		],
		[
			"the zone's page-speed script is in a page",
			"/terms: something of Cloudflare's is in it",
			forBrowsers(
				at(
					"/terms",
					text(
						"</body>",
						'<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js/v1"></script></body>',
					),
				),
			),
		],
		[
			"another script of the zone's is in a page",
			"/terms: something of Cloudflare's is in it",
			at(
				"/terms",
				text(
					"</body>",
					'<script defer src="/cdn-cgi/scripts/a.js"></script></body>',
				),
			),
		],
	];
}

export function buildRedGroupA(
	items: number,
	towns: number,
	ofKind: number,
	smallAt: number,
	same: Breaks,
	oneHead: (code: number) => Breaks,
): RedEntry[] {
	return [
		...buildHealthRed(items, towns, same),
		...buildItemAndListRed(),
		...buildFilterRed(items, ofKind),
		...buildPageMetaRed(),
		...buildSitemapRed(items, smallAt, oneHead),
		...buildExternalScriptRed(),
	];
}
