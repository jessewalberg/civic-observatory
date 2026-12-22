import { OLD_FUNCTIONS } from "../src/lib/site";
import {
	ACCESS_COOKIE,
	at,
	type Breaks,
	HOST,
	header,
	headerOf,
	PROSE,
	status,
	text,
} from "./check-release-harness";
import {
	CALL,
	ITEM,
	LABYRINTH,
	linked,
	OLD_CALL,
	type RedEntry,
	SCRIPT,
	STYLE,
	TOWN,
} from "./check-release-red-a";

function buildCrawlerRed(): RedEntry[] {
	const variants: [string, (link: string) => string][] = [
		[
			"is not hidden from readers",
			(link) => link.replace('aria-hidden="true" ', ""),
		],
		[
			"is not hidden by its style",
			(link) => link.replace("display: none !important; ", ""),
		],
		["has no style", (link) => link.replace(/ style="[^"]*"/, "")],
		[
			"has a handler and another style",
			() =>
				`<a href="https://${HOST}/cdn-cgi/content?id=probe" aria-hidden="true" rel="nofollow noopener" onclick="alert(1)" style="background:url(https://vrooplex.example/pixel)"></a>`,
		],
		[
			"has another attribute",
			(link) => link.replace("></a>", ' onclick="alert(1)"></a>'),
		],
		[
			"has another attribute before the others",
			(link) => link.replace("<a ", '<a target="_blank" '),
		],
		[
			"has an ID of another shape",
			(link) => link.replace(/id=[^"]+/, "id=probe"),
		],
		["is on another host", (link) => link.replace(HOST, "vrooplex.example")],
		[
			"is at another path",
			(link) => link.replace("/cdn-cgi/content", "/cdn-cgi/challenge"),
		],
		[
			"may be followed",
			(link) => link.replace("nofollow noopener", "noopener"),
		],
		["has text in it", (link) => link.replace("></a>", ">more</a>")],
		[
			"has an element in it",
			(link) => link.replace("></a>", '><img src="/favicon.svg"></a>'),
		],
		["is there twice", (link) => `${link}${link}`],
	];
	return variants.map(
		([what, change]): RedEntry => [
			`the zone's crawler link ${what}`,
			"/terms: something of Cloudflare's is in it",
			linked(change(LABYRINTH)),
		],
	);
}

function buildHeaderSecurityRed(): RedEntry[] {
	return [
		[
			"the edge may change a page",
			"/terms: cache-control is another value",
			at("/terms", headerOf("cache-control", ", no-transform", "")),
		],
		[
			"a page may be kept",
			"item page 1 of 10: cache-control is another value",
			at(ITEM, header("cache-control", "public, max-age=3600, no-transform")),
		],
		[
			"a page says nothing to the edge",
			"town page 1 of 3: cache-control is missing",
			at(TOWN, header("cache-control")),
		],
		[
			"HSTS is missing on /",
			"/: strict-transport-security is missing",
			at("/", header("strict-transport-security")),
		],
		[
			"a page may be framed",
			"/terms: x-frame-options is another value",
			at("/terms", header("x-frame-options", PROSE)),
		],
		[
			"a page sends its whole address on",
			"/: referrer-policy is another value",
			at("/", header("referrer-policy", PROSE)),
		],
		[
			"a page may use the camera",
			"/: permissions-policy is another value",
			at("/", header("permissions-policy", "camera=(self)")),
		],
		[
			"a page's type may be guessed",
			"/method: x-content-type-options is missing",
			at("/method", header("x-content-type-options")),
		],
		[
			"a page's policy is missing",
			"/: content-security-policy is missing",
			at("/", header("content-security-policy")),
		],
		[
			"a page's policy admits any inline script",
			"an inline script its policy does not admit",
			at(
				"/",
				headerOf(
					"content-security-policy",
					/'nonce-[0-9a-f]+'/,
					"'unsafe-inline'",
				),
			),
		],
		[
			"a page's policy admits another host",
			"an inline script its policy does not admit",
			at(
				"/",
				headerOf(
					"content-security-policy",
					"connect-src 'self'",
					"connect-src 'self' https://vrooplex.example",
				),
			),
		],
		[
			"an inline script has no nonce",
			"/terms: an inline script its policy does not admit",
			at("/terms", text("</body>", "<script>1</script></body>")),
		],
		[
			"a page is rate limited",
			"a page is rate limited",
			at(ITEM, header("ratelimit-policy", '"pages";q=1;w=60')),
		],
		[
			"/ names no script",
			"/: names no script or stylesheet",
			at("/", text("/assets/", "/elsewhere/")),
		],
		["a script is missing", "a script answered 404", at(SCRIPT, status(404))],
	];
}

function buildStaticAndHeadRed(small: string, smallAt: number): RedEntry[] {
	return [
		[
			"a page that is not read whole names another commit",
			`page ${smallAt} of the sitemap: x-commit-sha is another commit`,
			(path, reply, method) =>
				method === "HEAD" && path === small
					? { ...reply, ...header("x-commit-sha", "6".repeat(40))(reply) }
					: reply,
		],
		[
			"a page that is not read whole has no HSTS",
			`page ${smallAt} of the sitemap: strict-transport-security is missing`,
			(path, reply, method) =>
				method === "HEAD" && path === small
					? { ...reply, ...header("strict-transport-security")(reply) }
					: reply,
		],
		[
			"a 404 does not name its commit",
			"/no-such-page: x-commit-sha is no commit",
			at("/no-such-page", header("x-commit-sha")),
		],
		[
			"a 410 may be framed",
			"/pricing: x-frame-options is missing",
			at("/pricing", header("x-frame-options")),
		],
		[
			"the old function path's 404 has no policy",
			`${OLD_FUNCTIONS}/x: content-security-policy is missing`,
			at(OLD_CALL, header("content-security-policy")),
		],
		[
			"the old function path's 404 is another commit's",
			`${OLD_FUNCTIONS}/x: x-commit-sha is another commit`,
			at(OLD_CALL, header("x-commit-sha", "7".repeat(40))),
		],
		[
			"a refused call has no HSTS",
			"strict-transport-security is missing",
			at(CALL, header("strict-transport-security")),
		],
		[
			"a static file has no nosniff",
			"/favicon.svg: x-content-type-options is missing",
			at("/favicon.svg", header("x-content-type-options")),
		],
		[
			"a static file's policy is another",
			"/favicon.svg: content-security-policy is another value",
			at("/favicon.svg", header("content-security-policy", PROSE)),
		],
		[
			"a stylesheet is not kept",
			"a stylesheet: cache-control is another value",
			at(STYLE, header("cache-control", "no-store")),
		],
		[
			"the scripts name no server function",
			"name no server function",
			at(SCRIPT, text(/[0-9a-f]{64}/g, "none")),
		],
		[
			"a script calls the old function path",
			`name ${OLD_FUNCTIONS}, which the zone blocks`,
			at(SCRIPT, text(/^/, `/* ${OLD_FUNCTIONS}/ */`)),
		],
	];
}

function buildCallsAndVendorRed(blocked: Breaks): RedEntry[] {
	return [
		[
			"something blocks the pages' own calls",
			"a call under /_fn that says nothing answered 403",
			at(CALL, () => ({ status: 403, headers: {}, body: "blocked" })),
		],
		[
			"a call that says nothing is answered",
			"a call under /_fn that says nothing answered 200",
			at(CALL, status(200)),
		],
		[
			"the limit is not bound",
			"a call: the limit (60 a minute) is not bound",
			at(CALL, header("ratelimit-policy")),
		],
		[
			"the limit is another",
			"a call: the limit (60 a minute) is another",
			at(CALL, header("ratelimit-policy", '"calls";q=6000;w=60')),
		],
		[
			"the old function path answers",
			`${OLD_FUNCTIONS} answered 200`,
			at(OLD_CALL, status(200)),
		],
		[
			"the old function path is blocked where no zone is",
			`${OLD_FUNCTIONS} answered 403`,
			blocked,
		],
		[
			"the old function path answers a function",
			`${OLD_FUNCTIONS} answered a server function`,
			at(OLD_CALL, header("x-tss-serialized", "true")),
		],
		[
			"a page sets a cookie",
			"/method: sets a cookie",
			at("/method", header("set-cookie", "a=b")),
		],
		[
			"a page sets Access's cookie, where no Access is",
			"/method: sets a cookie",
			at("/method", header("set-cookie", ACCESS_COOKIE)),
		],
		[
			"the old app's sign-in is in a header",
			"/: has a header of the old app's",
			at("/", header("x-clerk-auth-status", PROSE)),
		],
		[
			"the old app's sign-in is in a page",
			"/: names one of the old app's vendors",
			at("/", text("</body>", "<!-- https://x.clerk.accounts.dev --></body>")),
		],
		[
			"the old app's database is in a page",
			"/: names one of the old app's vendors",
			at("/", text("</body>", "<!-- https://x.convex.cloud --></body>")),
		],
		[
			"the old app's other sign-in is in a script",
			"a script: names one of the old app's vendors",
			at(SCRIPT, text(/^/, "/* WorkOS */")),
		],
		[
			"the old app's database is in a script",
			"a script: names one of the old app's vendors",
			at(SCRIPT, text(/^/, "/* convex */")),
		],
		[
			"a page's frame names the old app's sign-in",
			"its frame names one of the old app's vendors",
			at("/terms", text("</footer>", "<p>Sign in with Clerk</p></footer>")),
		],
	];
}

export function buildRedGroupB(
	small: string,
	smallAt: number,
	blocked: Breaks,
): RedEntry[] {
	return [
		...buildCrawlerRed(),
		...buildHeaderSecurityRed(),
		...buildStaticAndHeadRed(small, smallAt),
		...buildCallsAndVendorRed(blocked),
	];
}
