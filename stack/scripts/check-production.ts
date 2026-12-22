// The release check production.yml runs (docs/runbooks/release.md). Public requests
// only, no credential; APP_RELEASE is the full commit SHA the job deployed.
//   bun scripts/check-production.ts workers.dev cutover
//   bun scripts/check-production.ts https://civicobservatory.com cutover|release|reachable
//   bun scripts/check-production.ts https://<the preview's address> preview
import { BOARD_TYPES, KINDS } from "../src/lib/docket";
import { CALLS, limitPolicy, PAGE_SIZE } from "../src/lib/limits";
import { FUNCTIONS, OLD_FUNCTIONS, ORIGIN } from "../src/lib/site";
import {
	type Answer,
	assetName,
	checkGoneAndMissing,
	checkHealthCore,
	checkRobotsAndHttp,
	checkSamplePages,
	checkWholePageMeta,
	parseSitemapPaths,
	resolveTarget,
	runSettledCheck,
	serverFnInit,
	waitForCommit,
} from "./check-production-helpers";
import {
	page,
	politely,
	SECURITY_HEADERS,
	type SeenPage,
	staticHeaders,
	VENDOR_CODE,
	VENDORS,
} from "./check-production-page";
import { type Docket, expectedDocket } from "./docket-health";
import {
	commit,
	complain,
	fail,
	keep,
	type Line,
	publicOutput,
	say,
	told,
	word,
} from "./public-log";
import { GONE, MISSING } from "./release-words";

const where = process.argv[2] ?? "";
const mode = process.argv[3] ?? "";
const preview = mode === "preview";
const expected = process.env.APP_RELEASE ?? "";
const own = where === "workers.dev";
const onDomain = where === ORIGIN;
const addressIsGood =
	own ||
	onDomain ||
	(preview &&
		/^(https:\/\/[a-z0-9.-]+|http:\/\/127\.0\.0\.1:\d+)$/.test(where));
const label = own
	? told`the new Worker's own address`
	: onDomain
		? word(ORIGIN)
		: told`the preview`;
const COMMIT = () => commit(expected);
const BLOCK = word(OLD_FUNCTIONS);
let base = where;
let local = false;

const ACCESS: Record<string, string> = preview
	? {
			"CF-Access-Client-Id": process.env.CF_ACCESS_CLIENT_ID ?? "",
			"CF-Access-Client-Secret": process.env.CF_ACCESS_CLIENT_SECRET ?? "",
		}
	: {};

async function ask(
	from: string,
	path: string,
	name: Line,
	init: RequestInit = {},
): Promise<Answer> {
	const response = await fetch(new URL(path, from), {
		...init,
		redirect: "manual",
		keepalive: false,
		headers: {
			"User-Agent": `civic-observatory-release-check/1 (+${ORIGIN})`,
			"Cache-Control": "no-cache",
			Accept: "text/html",
			...(init.headers as Record<string, string>),
		},
		signal: AbortSignal.timeout(20_000),
	});
	return {
		name,
		path,
		status: response.status,
		headers: response.headers,
		body: await response.text(),
	};
}
const get = (path: string, name: Line, init: RequestInit = {}) =>
	ask(base, path, name, {
		...init,
		headers: { ...ACCESS, ...(init.headers as Record<string, string>) },
	});

const state = (value: string | null) =>
	value === null ? told`missing` : told`another value`;

const LABYRINTH =
	/<a href="https:\/\/civicobservatory\.com\/cdn-cgi\/content\?id=[\w-]{43}-\d{10}\.\d{1,7}-\d(?:\.\d){3}-[\w.-]{16,200}" aria-hidden="true" rel="nofollow noopener" style="display: none !important; visibility: hidden !important"><\/a>/;
let labyrinth = 0;

function totalOf(seen: SeenPage): number | undefined {
	const notes = seen.notes.map((note) => note.replace(/\s+/g, " ").trim());
	const none = notes.some((note) => note.startsWith("No items match."));
	const [, from, to, of] =
		notes
			.map((note) =>
				/^Items (\d{1,7}) to (\d{1,7}) of (\d{1,7}), newest first/.exec(note),
			)
			.find(Boolean)
			?.map(Number) ?? [];
	if (of === undefined) return none && seen.entries === 0 ? 0 : undefined;
	return !none &&
		of > 0 &&
		from === 1 &&
		to === Math.min(of, PAGE_SIZE) &&
		seen.entries === to
		? of
		: undefined;
}

function makeChecker(found: Line[]) {
	const expect = (condition: boolean, problem: Line, seen?: unknown) => {
		if (condition) return;
		found.push(problem);
		if (seen !== undefined) keep(`${problem}: ${JSON.stringify(seen)}`);
	};
	const header = (answer: Answer, name: string, good: boolean) => {
		const value = answer.headers.get(name);
		expect(good, told`${answer.name}: ${word(name)} is ${state(value)}`, value);
	};
	const secured = (answer: Answer) => {
		for (const [name, pattern] of SECURITY_HEADERS)
			header(answer, name, pattern.test(answer.headers.get(name) ?? ""));
	};
	const clean = (answer: Answer) => {
		const cookies = answer.headers
			.getSetCookie()
			.filter((cookie) => !preview || !cookie.startsWith("CF_Authorization="));
		expect(cookies.length === 0, told`${answer.name}: sets a cookie`);
		const vendor = [...answer.headers].find(([name, value]) =>
			VENDORS.test(`${name.replace(/[-_]/g, " ")} ${value}`),
		);
		expect(
			!vendor,
			told`${answer.name}: has a header of the old app's`,
			vendor,
		);
		expect(
			!VENDOR_CODE.test(answer.body),
			told`${answer.name}: names one of the old app's vendors`,
		);
	};
	const ours = (answer: Answer) => {
		clean(answer);
		const said = answer.headers.get("x-commit-sha");
		expect(
			said === expected,
			told`${answer.name}: x-commit-sha is ${commit(said)}`,
			said,
		);
		header(
			answer,
			"x-robots-tag",
			/noindex/i.test(answer.headers.get("x-robots-tag") ?? "") === preview,
		);
		secured(answer);
	};
	return { expect, header, clean, ours };
}
type Checker = ReturnType<typeof makeChecker>;

function makeWholePage(checker: Checker) {
	const { expect, header, ours } = checker;
	return async (
		path: string,
		name: Line,
		{ status = 200, list: aList = false, plain = false } = {},
	) => {
		const answer = await get(path, name);
		const body = answer.body.replace(LABYRINTH, "");
		if (body !== answer.body) labyrinth += 1;
		const seen = await page(body);
		ours(answer);
		checkWholePageMeta(checker, {
			answer,
			body,
			seen,
			path,
			name,
			expected,
			status,
			aList,
			plain,
		});
		expect(
			seen.foreign.size === 0,
			told`${name}: loads ${seen.foreign.size} files from elsewhere`,
			[...seen.foreign],
		);
		header(
			answer,
			"cache-control",
			answer.headers.get("cache-control") ===
				"public, max-age=0, must-revalidate, no-transform",
		);
		return seen;
	};
}
type WholePage = ReturnType<typeof makeWholePage>;

async function checkSitemapAndPages(
	checker: Checker,
	wholePage: WholePage,
	docket: Docket | null,
) {
	const { expect, ours } = checker;
	const sitemap = await get("/sitemap.xml", word("/sitemap.xml"));
	const { paths, items, towns } = parseSitemapPaths(checker, sitemap, docket);
	let alive = 0;
	await politely([...paths.entries()], async ([at, path]) => {
		const answer = await get(path, told`page ${at + 1} of the sitemap`, {
			method: "HEAD",
		});
		ours(answer);
		if (answer.status === 200) alive += 1;
		else
			expect(
				false,
				told`page ${at + 1} of the sitemap answered ${answer.status}`,
				path,
			);
	});
	expect(
		alive === paths.length,
		told`${paths.length - alive} pages of the sitemap do not answer 200`,
	);
	const home = await checkSamplePages(
		checker,
		wholePage,
		totalOf,
		items,
		towns,
		docket,
	);
	return { home, towns };
}

interface Filter {
	path: string;
	name: Line;
	town?: string;
}

async function checkFilters(
	{ expect, ours }: Checker,
	wholePage: WholePage,
	towns: string[],
	docket: Docket | null,
) {
	const counts = new Map<string, number>();
	const readList = async ({ path, name, town }: Filter) => {
		const answer = await get(path, name);
		ours(answer);
		expect(answer.status === 200, told`${name} answered ${answer.status}`);
		const seen = await page(answer.body);
		const total = totalOf(seen);
		expect(
			total !== undefined,
			told`${name} shows neither items nor that there are none`,
			seen.notes,
		);
		expect(
			!town || seen.towns.every((link) => link === `/town/${town}`),
			told`${name} shows an item of another town`,
			seen.towns,
		);
		counts.set(path, total ?? 0);
		return total ?? 0;
	};
	const whole = async (called: Line, all: Filter[], of: number | undefined) => {
		await politely(all, async (one) => {
			await readList(one);
		});
		const sum = all.reduce((so, { path }) => so + (counts.get(path) ?? 0), 0);
		expect(
			sum === of,
			told`the lists of every ${called} hold ${sum} items in all, not ${of ?? 0}`,
		);
	};
	const kinds = Object.keys(KINDS).map((kind) => ({
		path: `/?kind=${kind}`,
		name: told`the list of kind ${word(kind)}`,
	}));
	const boards = Object.keys(BOARD_TYPES).map((board) => ({
		path: `/?board=${board}`,
		name: told`the list of board ${word(board)}`,
	}));
	const slugs = towns
		.map((path) => path.slice("/town/".length))
		.filter((slug) => /^[a-z0-9-]{1,60}$/.test(slug));
	const places: Filter[] = slugs.map((slug, at) => ({
		path: `/?town=${slug}`,
		name: told`the list of town ${at + 1} of ${slugs.length}`,
		town: slug,
	}));
	await whole(told`kind`, kinds, docket?.items);
	await whole(told`board`, boards, docket?.items);
	await whole(told`town`, places, docket?.items);
	const all: Filter[] = [...kinds, ...boards, ...places];
	const holds = ({ path }: Filter) => counts.get(path) ?? 0;
	for (const some of [kinds, boards, places]) {
		const one = (some as Filter[]).find((filter) => holds(filter) > 0);
		if (one) {
			const seen = await wholePage(one.path, one.name, { list: true });
			expect(
				(totalOf(seen) ?? 0) > 0 && seen.entries > 0,
				told`${one.name} lists no item`,
			);
		}
	}
	let empty = all.find((filter) => holds(filter) === 0);
	const [smallest] = [...places].sort((a, b) => holds(a) - holds(b));
	if (!empty && smallest) {
		const inTown = kinds.map(({ path, name }) => ({
			path: `${smallest.path}&${path.slice(2)}`,
			name: told`${name} in ${smallest.name}`,
			town: smallest.town,
		}));
		await whole(told`kind of a town`, inTown, holds(smallest));
		empty = inTown.find((filter) => holds(filter) === 0);
	}
	if (empty) {
		const seen = await wholePage(empty.path, empty.name, { list: true });
		expect(
			totalOf(seen) === 0,
			told`${empty.name} does not say that it has no items`,
		);
	}
}

async function checkStaticAndCalls(checker: Checker, home: SeenPage) {
	const { expect, clean, ours } = checker;
	expect(
		[...home.assets].some((path) => path.endsWith(".js")) &&
			[...home.assets].some((path) => path.endsWith(".css")),
		told`/: names no script or stylesheet`,
	);
	let scripts = "";
	for (const [at, path] of [...home.assets, "/favicon.svg"].entries()) {
		const name = assetName(at, path);
		const answer = await get(path, name, { headers: { Accept: "*/*" } });
		expect(answer.status === 200, told`${name} answered ${answer.status}`);
		clean(answer);
		for (const [key, value] of staticHeaders(path))
			expect(
				answer.headers.get(key) === value,
				told`${name}: ${word(key)} is ${state(answer.headers.get(key))}, not what public/_headers says`,
				answer.headers.get(key),
			);
		expect(
			!VENDORS.test(answer.body),
			told`${name}: names one of the old app's vendors`,
		);
		if (path.endsWith(".js")) scripts += answer.body;
	}
	expect(
		!scripts.includes(OLD_FUNCTIONS),
		told`the pages' scripts name ${BLOCK}, which the zone blocks`,
	);
	const id = /(?<=[`'"])[0-9a-f]{64}(?=[`'"])/.exec(scripts)?.[0];
	expect(id !== undefined, told`the pages' scripts name no server function`);
	const call = await get(
		`${FUNCTIONS}/${id ?? "none"}`,
		told`a call`,
		serverFnInit(base),
	);
	ours(call);
	expect(
		call.status === 400,
		told`a call under ${word(FUNCTIONS)} that says nothing answered ${call.status}`,
	);
	const limit = call.headers.get("ratelimit-policy");
	expect(
		limit === limitPolicy,
		told`a call: the limit (${CALLS.calls} a minute) is ${limit === null ? told`not bound` : told`another`}`,
		limit,
	);
	const old = await get(`${OLD_FUNCTIONS}/x`, told`${BLOCK}/x`);
	if (onDomain) clean(old);
	else ours(old);
	expect(
		onDomain
			? old.status === 403 &&
					!old.headers.has("x-commit-sha") &&
					!old.headers.has("cf-mitigated")
			: old.status === 404,
		onDomain
			? told`${BLOCK} answered ${old.status}: THE ZONE'S BLOCK IS GONE, or is not what answers (docs/runbooks/release.md, section 7)`
			: told`${BLOCK} answered ${old.status}`,
	);
	expect(
		!old.headers.has("x-tss-serialized"),
		told`${BLOCK} answered a server function`,
	);
	await checkRobotsAndHttp(checker, { preview, onDomain, local, get, ask });
}

async function problems(): Promise<Line[]> {
	const found: Line[] = [];
	labyrinth = 0;
	const checker = makeChecker(found);
	const wholePage = makeWholePage(checker);
	if (preview) {
		const outside = await ask(base, "/", word("/"));
		checker.expect(
			([401, 403].includes(outside.status) ||
				(outside.status === 302 &&
					/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com\//.test(
						outside.headers.get("location") ?? "",
					))) &&
				!outside.headers.has("x-commit-sha"),
			told`/ answered ${outside.status} to a request without Access's token`,
		);
	}
	const health = await get("/api/health", word("/api/health"));
	const docket = checkHealthCore(checker, health, { expected, mode, preview });
	const before = expectedDocket(process.env.EXPECT_DOCKET);
	if (before)
		checker.expect(
			JSON.stringify(before) === JSON.stringify(docket),
			told`/api/health: release ${docket?.release ?? 0} with ${docket?.items ?? 0} items, not the one the wait saw (release ${before.release}, ${before.items} items)`,
		);
	const { home, towns } = await checkSitemapAndPages(
		checker,
		wholePage,
		docket,
	);
	await checkFilters(checker, wholePage, towns, docket);
	await checkGoneAndMissing(wholePage, GONE, MISSING);
	await checkStaticAndCalls(checker, home);
	return found;
}

async function reachable() {
	const home = await get("/", word("/"));
	if (home.headers.has("cf-mitigated") || home.status === 403)
		return fail`${label} challenges this machine (${home.status}), so the check after the move could not read it. Nothing was moved.`;
	const old = await get(`${OLD_FUNCTIONS}/x`, BLOCK);
	if (
		old.status !== 403 ||
		old.headers.has("cf-mitigated") ||
		old.headers.has("x-commit-sha")
	)
		return fail`${label}: ${BLOCK} answered ${old.status}, so the zone's block is gone. Nothing was moved.`;
	say(
		told`${label} answers this machine: ${home.status}; the zone blocks ${BLOCK}.`,
	);
}

async function main() {
	publicOutput();
	({ base, local } = resolveTarget({
		where,
		mode,
		own,
		onDomain,
		addressIsGood,
		expected,
		access: ACCESS,
	}));
	if (mode === "reachable") return reachable();
	await waitForCommit({ local, expected, label, commitLabel: COMMIT, get });
	return runSettledCheck({
		local,
		preview,
		onDomain,
		label,
		block: BLOCK,
		commitLabel: COMMIT,
		problems,
		getLabyrinth: () => labyrinth,
	});
}

main().catch((error: unknown) => {
	complain(error, told`The check failed.`);
	process.exitCode = 1;
});
