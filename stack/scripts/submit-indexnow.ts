// `bun scripts/submit-indexnow.ts [--dry-run | --send] [--stage <stage>] [<path> ...]`:
// tells IndexNow's search engines (Bing, DuckDuckGo via Bing, Yandex; not Google)
// which pages a release added or changed (stack/README.md, "Telling search engines").
// By hand on the host, once, after a release whose card said so; nothing in the
// Worker, the build, CI or production.yml runs it. Patterned after
// theroomofrequirement/along-195's stack/scripts/submit-indexnow.ts.
//
// With no path it takes every address of the live sitemap; a path must be one of
// them. Without --send (or with --dry-run) it reads the site and prints the request
// and JSON it would send, without sending anything. With --send it POSTs that JSON
// once to IndexNow, prints the status and the answer's body, and never retries.
// Only production may send: any other stage (--stage, APP_ENV, ALCHEMY_STAGE),
// any non-production site with X-Robots-Tag: noindex, or a local site with the
// real IndexNow endpoint is refused before any POST.
//
// It refuses, and sends nothing, unless the key file answers 200 with the media
// type exactly text/plain and exactly the key's bytes (no byte-order mark, no
// newline), and the sitemap answers 200, writes every entry as <loc>address</loc>,
// begins with the four fixed pages in order, and lists only /town/<slug> and
// /item/<id> pages after them, each once.
// https://www.indexnow.org/documentation (read 2026-12-14)
import { isItemId, isSlug } from "../src/lib/docket";
import { INDEXNOW_KEY, KEY_LOCATION, KEY_PATH } from "../src/lib/indexnow";
import { ORIGIN } from "../src/lib/site";

const HOST = new URL(ORIGIN).hostname;
const LOCAL = /^http:\/\/127\.0\.0\.1:\d{1,5}$/;
const REAL_API = "https://api.indexnow.org";
/** IndexNow's most addresses in one POST. */
const MOST = 10_000;
const FIXED = ["/", "/method", "/privacy", "/terms"].map(
	(path) => `${ORIGIN}${path}`,
);
const USE =
	"Use: bun scripts/submit-indexnow.ts [--dry-run | --send] [--stage production] [<path> ...]";

function fail(message: string): never {
	console.error(`submit-indexnow: ${message} Nothing was sent.`);
	process.exit(1);
}

/** The real address, or one on this machine; nothing else. */
function place(name: string, real: string): string {
	const value = process.env[name]?.trim() || real;
	if (value !== real && !LOCAL.test(value))
		fail(`${name} may only be ${real} or http://127.0.0.1:<port>.`);
	return value;
}

const site = place("INDEXNOW_SITE", ORIGIN);
const api = place("INDEXNOW_API", REAL_API);

let send = false;
let dryRun = false;
let stageFlag: string | undefined;
const rawPaths: string[] = [];
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 1) {
	const word = argv[i] ?? "";
	if (word === "--send") {
		send = true;
	} else if (word === "--dry-run") {
		dryRun = true;
	} else if (word === "--stage") {
		const next = argv[i + 1];
		if (!next || next.startsWith("-")) fail(`--stage requires a value. ${USE}`);
		stageFlag = next;
		i += 1;
	} else if (word.startsWith("--stage=")) {
		stageFlag = word.slice("--stage=".length);
		if (!stageFlag) fail(`--stage requires a value. ${USE}`);
	} else if (word.startsWith("-")) {
		fail(`Unknown ${word}. ${USE}`);
	} else {
		rawPaths.push(word);
	}
}
if (send && dryRun) fail(`Cannot combine --send and --dry-run. ${USE}`);

// Every stage setting that is given must name the same stage: one that says
// production never outvotes another that says otherwise.
const stages = [
	stageFlag,
	process.env.ALCHEMY_STAGE?.trim(),
	process.env.APP_ENV?.trim(),
].filter((value): value is string => value !== undefined);
if (new Set(stages).size > 1)
	fail(`The stage settings disagree (${stages.join(", ")}); nothing is sent.`);
const stage = stages[0] ?? "production";
if (send && stage !== "production")
	fail(`Only production may send to IndexNow (stage is ${stage}).`);
if (send && api === REAL_API && site !== ORIGIN)
	fail("A local copy of the site is never sent to the real endpoint.");

const given = [...new Set(rawPaths)];
const malformed = given.filter((path) => !/^\/[a-z0-9/-]*$/.test(path));
if (malformed.length)
	fail(`Not a path of this site: ${malformed.join(", ")}. ${USE}`);

/**
 * A sitemap's addresses, read outside XML comments, or null when one of its
 * entries is written in any other way than `<loc>address</loc>`. XML has other
 * spellings a search engine reads (a space or a prefix in the tag, CDATA, an
 * entity, spaces around the address, a DOCTYPE's entities) and a narrower
 * reading would skip; this site never writes them, so any of them refuses.
 * Every element named loc, in any spelling, is counted.
 */
const locsOf = (xml: string): string[] | null => {
	const text = xml.replace(/<!--[\s\S]*?-->/g, "");
	if (/<!\[CDATA\[|<!DOCTYPE|<!ENTITY/i.test(text)) return null;
	const elements = text.match(/<(?:[^\s<>/!?:]+:)?loc(?=[\s/>])/gi) ?? [];
	const exact = [...text.matchAll(/<loc>([^<>&\s]+)<\/loc>/g)].map(
		([, loc]) => loc ?? "",
	);
	return elements.length === exact.length ? exact : null;
};

const isAllowedDynamic = (loc: string): boolean => {
	if (!loc.startsWith(ORIGIN)) return false;
	const path = loc.slice(ORIGIN.length);
	if (path.startsWith("/town/")) return isSlug(path.slice("/town/".length), 60);
	if (path.startsWith("/item/")) return isItemId(path.slice("/item/".length));
	return false;
};

/** One GET of the site, never followed, never cached: status, type, robots and exact bytes. */
async function read(path: string): Promise<{
	status: number;
	type: string;
	robots: string;
	bytes: Uint8Array;
}> {
	const url = `${site}${path}`;
	try {
		const answer = await fetch(url, {
			redirect: "manual",
			keepalive: false,
			headers: { "Cache-Control": "no-cache" },
			signal: AbortSignal.timeout(20_000),
		});
		// The bytes, not text(): text() drops a leading byte-order mark.
		return {
			status: answer.status,
			type: answer.headers.get("content-type") ?? "",
			robots: answer.headers.get("x-robots-tag") ?? "",
			bytes: new Uint8Array(await answer.arrayBuffer()),
		};
	} catch {
		fail(`${url} does not answer.`);
	}
}

/** The media type alone, parameters aside: "text/plainx" is not "text/plain". */
const mediaType = (type: string) =>
	(type.split(";")[0] ?? "").trim().toLowerCase();
const keyBytes = new TextEncoder().encode(INDEXNOW_KEY);
const keyFile = await read(KEY_PATH);
if (
	keyFile.status !== 200 ||
	mediaType(keyFile.type) !== "text/plain" ||
	keyFile.bytes.length !== keyBytes.length ||
	keyFile.bytes.some((byte, i) => byte !== keyBytes[i])
)
	fail(
		`${site}${KEY_PATH} answers ${keyFile.status} (${keyFile.type || "no type"}, ${keyFile.bytes.length} bytes), ` +
			`not 200 text/plain with exactly the key's ${keyBytes.length} bytes.`,
	);

const sitemap = await read("/sitemap.xml");
if (sitemap.status !== 200)
	fail(`${site}/sitemap.xml answers ${sitemap.status}, not 200.`);
if (send && /noindex/i.test(sitemap.robots))
	fail(
		`${site}/sitemap.xml carries X-Robots-Tag: ${sitemap.robots} (only production may send).`,
	);

const listed =
	locsOf(new TextDecoder().decode(sitemap.bytes)) ??
	fail(
		`${site}/sitemap.xml has an entry not written <loc>address</loc> (a space or prefix in the tag, CDATA, an entity, ` +
			"spaces around the address, or a DOCTYPE), which this sender does not read. Send from a clean checkout of the released commit.",
	);
const twice = [
	...new Set(listed.filter((loc, i) => listed.indexOf(loc) !== i)),
];
const unknown = [
	...new Set(
		listed.filter((loc) => !FIXED.includes(loc) && !isAllowedDynamic(loc)),
	),
];
const mismatch = [
	JSON.stringify(listed.slice(0, FIXED.length)) === JSON.stringify(FIXED)
		? ""
		: `The live sitemap does not begin with the ${FIXED.length} fixed addresses in order.`,
	unknown.length
		? `In the live sitemap but not among this site's addresses: ${unknown.join(", ")}.`
		: "",
	twice.length ? `Listed twice in the live sitemap: ${twice.join(", ")}.` : "",
].filter(Boolean);
if (mismatch.length)
	fail(
		`${mismatch.join(" ")} Send from a clean checkout of the released commit.`,
	);

const notListed = given.filter((path) => !listed.includes(`${ORIGIN}${path}`));
if (notListed.length) fail(`Not in the live sitemap: ${notListed.join(", ")}.`);
const urlList = given.length ? given.map((path) => `${ORIGIN}${path}`) : listed;
if (urlList.length === 0 || urlList.length > MOST)
	fail(`${urlList.length} addresses: IndexNow takes 1 to ${MOST}.`);

const body = JSON.stringify({
	host: HOST,
	key: INDEXNOW_KEY,
	keyLocation: KEY_LOCATION,
	urlList,
});
console.log(
	`${send ? "POST" : "Would POST"} ${urlList.length} addresses to ${api}/indexnow (Content-Type: application/json; charset=utf-8):`,
);
console.log(body);
if (!send) process.exit(0);

let answer: Response;
try {
	answer = await fetch(`${api}/indexnow`, {
		method: "POST",
		headers: { "Content-Type": "application/json; charset=utf-8" },
		body,
		redirect: "manual",
		keepalive: false,
		signal: AbortSignal.timeout(60_000),
	});
} catch {
	console.error(
		"submit-indexnow: IndexNow did not answer. Do not send again today.",
	);
	process.exit(1);
}
let text = "";
let unread = false;
try {
	text = await answer.text();
} catch {
	unread = true;
}
const MEANING: Record<number, string> = {
	200: "taken",
	202: "received; the key is not checked yet (usual the first time)",
	400: "bad format",
	403: "key not valid: the key file not found, or the key not in it",
	422: "an address not of this host, or the key not of the protocol's form",
	429: "too many requests",
};
console.log(
	`IndexNow answered ${answer.status} (${MEANING[answer.status] ?? "not in IndexNow's list"}), ` +
		`${answer.headers.get("content-type") || "no type"}: ${unread ? "(the body could not be read)" : text || "(empty)"}`,
);
process.exit(answer.status === 200 || answer.status === 202 ? 0 : 1);
