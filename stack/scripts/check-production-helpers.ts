import { ORIGIN } from "../src/lib/site";
import {
	file,
	ITEM_PAGES,
	listed,
	type SeenPage,
	spaced,
	TOWN_PAGES,
	VENDORS,
} from "./check-production-page";
import { SITE, workersDev } from "./cloudflare-api";
import { type Docket, MIN_ITEMS, readDocket } from "./docket-health";
import {
	classOf,
	commit,
	fail,
	keep,
	type Line,
	list,
	say,
	Told,
	told,
	word,
} from "./public-log";
import { FIXED, HOSTNAME } from "./release-words";

export interface Answer {
	name: Line;
	path: string;
	status: number;
	headers: Headers;
	body: string;
}

export interface CheckCallbacks {
	expect: (condition: boolean, problem: Line, seen?: unknown) => void;
	header: (answer: Answer, name: string, good: boolean) => void;
	ours: (answer: Answer) => void;
}

export async function checkGoneAndMissing(
	wholePage: (
		path: string,
		name: Line,
		opts?: { status?: number; list?: boolean; plain?: boolean },
	) => Promise<SeenPage>,
	gone: readonly string[],
	missing: readonly string[],
) {
	for (const path of gone)
		await wholePage(path, word(path), { status: 410, plain: true });
	for (const path of missing)
		await wholePage(path, word(path), { status: 404, plain: true });
}

export function assetName(at: number, path: string): Line {
	if (path.endsWith(".js")) return told`file ${at + 1}, a script`;
	if (path.endsWith(".css")) return told`file ${at + 1}, a stylesheet`;
	return word(path, told`file ${at + 1}`);
}

export function serverFnInit(base: string): RequestInit {
	return {
		method: "POST",
		headers: {
			Accept: "application/json",
			"Content-Type": "application/json",
			"x-tsr-serverfn": "true",
			Origin: new URL(base).origin,
			"Sec-Fetch-Site": "same-origin",
		},
		body: "[]",
	};
}

export function resolveTarget(opts: {
	where: string;
	mode: string;
	own: boolean;
	onDomain: boolean;
	addressIsGood: boolean;
	expected: string;
	access: Record<string, string>;
}): { base: string; local: boolean } {
	if (process.argv.length !== 4 || !opts.addressIsGood)
		fail`Use: bun scripts/check-production.ts workers.dev cutover | ${word(ORIGIN)} reachable|cutover|release | https://<host> preview`;
	if (
		opts.own
			? opts.mode !== "cutover"
			: !["reachable", "cutover", "release", "preview"].includes(opts.mode)
	)
		fail`The last argument is cutover, release, reachable or preview.`;
	const base = opts.own ? workersDev() : opts.onDomain ? SITE() : opts.where;
	const local = base.startsWith("http://127.0.0.1");
	if (opts.mode !== "reachable") {
		if (!/^[0-9a-f]{40}$/.test(opts.expected))
			fail`Set APP_RELEASE to the full deployed commit SHA.`;
		if (Object.values(opts.access).includes(""))
			fail`Set CF_ACCESS_CLIENT_ID and CF_ACCESS_CLIENT_SECRET (the preview's verifier token).`;
	}
	return { base, local };
}

export function checkWholePageMeta(
	{ expect }: CheckCallbacks,
	opts: {
		answer: Answer;
		body: string;
		seen: SeenPage;
		path: string;
		name: Line;
		expected: string;
		status: number;
		aList: boolean;
		plain: boolean;
	},
) {
	const { answer, body, seen, path, name, expected, status, aList, plain } =
		opts;
	expect(answer.status === status, told`${name} answered ${answer.status}`);
	expect(
		/^text\/html/.test(answer.headers.get("content-type") ?? ""),
		told`${name}: not HTML`,
	);
	expect(
		seen.commit.length === 1 && seen.commit[0] === expected,
		told`${name}: <meta name="commit"> is ${commit(seen.commit[0])}`,
		seen.commit,
	);
	expect(
		!VENDORS.test(seen.frame),
		told`${name}: its frame names one of the old app's vendors`,
	);
	if (!plain)
		expect(
			seen.canonical.length === 1 && seen.canonical[0] === `${ORIGIN}${path}`,
			told`${name}: its canonical address is not its own`,
			seen.canonical,
		);
	expect(
		plain || seen.robots.join() === (aList ? "noindex, follow" : ""),
		told`${name}: its robots meta is not as it must be`,
		seen.robots,
	);
	expect(
		!/cloudflareinsights|\/cdn-cgi\//.test(body),
		told`${name}: something of Cloudflare's is in it`,
	);
	const policy = answer.headers.get("content-security-policy") ?? "";
	const nonce = /script-src 'self' 'nonce-([0-9a-f]{32})';/.exec(policy)?.[1];
	expect(
		nonce !== undefined &&
			!/unsafe|https?:|\*/.test(policy) &&
			seen.inlineNonces.length > 0 &&
			seen.inlineNonces.every((value) => value === nonce),
		told`${name}: an inline script its policy does not admit`,
	);
	expect(
		!answer.headers.has("ratelimit-policy"),
		told`${name}: a page is rate limited`,
	);
}

export function checkHealthCore(
	{ expect, header, ours }: CheckCallbacks,
	health: Answer,
	opts: { expected: string; mode: string; preview: boolean },
): Docket | null {
	ours(health);
	const said = readDocket(health.body);
	const { docket } = said;
	expect(health.status === 200, told`/api/health answered ${health.status}`);
	header(
		health,
		"cache-control",
		health.headers.get("cache-control") === "no-store",
	);
	expect(
		said.commit === opts.expected,
		told`/api/health: it reports ${commit(said.commit)}`,
	);
	expect(
		said.database === "reachable",
		told`/api/health: the database is ${said.database === "unreachable" ? told`unreachable` : told`unstated`}`,
	);
	expect(
		opts.mode === "cutover"
			? said.signup === "closed"
			: said.signup === "closed" || said.signup === "open",
		told`/api/health: sign-up is ${said.signup === "open" ? told`open` : told`unstated`}`,
	);
	expect(
		docket !== null && (opts.preview || docket.items >= MIN_ITEMS),
		docket
			? told`/api/health: release ${docket.release} has ${docket.items} items, fewer than ${MIN_ITEMS}`
			: told`/api/health: no release is loaded`,
	);
	return docket;
}

export function parseSitemapPaths(
	{ expect, ours }: CheckCallbacks,
	sitemap: Answer,
	docket: Docket | null,
) {
	ours(sitemap);
	const urls = listed(sitemap.body);
	const paths = urls
		.filter((url) => url.startsWith(`${ORIGIN}/`))
		.map((url) => url.slice(ORIGIN.length));
	const items = paths.filter((path) => path.startsWith("/item/"));
	const towns = paths.filter((path) => path.startsWith("/town/"));
	expect(
		sitemap.status === 200 &&
			/^application\/xml/.test(sitemap.headers.get("content-type") ?? ""),
		told`/sitemap.xml answered ${sitemap.status}, or is not XML`,
	);
	expect(
		paths.length === urls.length &&
			new Set(paths).size === paths.length &&
			FIXED.every((path) => paths.includes(path)) &&
			items.length === docket?.items &&
			towns.length === docket?.towns &&
			paths.length === FIXED.length + items.length + towns.length,
		told`/sitemap.xml lists ${urls.length} pages, ${items.length} of them items and ${towns.length} towns; health says ${docket?.items ?? 0} and ${docket?.towns ?? 0}, and ${FIXED.length} are fixed`,
	);
	return { paths, items, towns };
}

export async function checkSamplePages(
	{ expect }: CheckCallbacks,
	wholePage: (path: string, name: Line) => Promise<SeenPage>,
	totalOf: (seen: SeenPage) => number | undefined,
	items: string[],
	towns: string[],
	docket: Docket | null,
) {
	const home = await wholePage("/", word("/"));
	expect(
		totalOf(home) === docket?.items,
		told`/: does not list the items of the release`,
		home.notes,
	);
	for (const path of FIXED.slice(1)) await wholePage(path, word(path));
	for (const [at, path] of spaced(items, ITEM_PAGES).entries()) {
		const name = told`item page ${at + 1} of ${ITEM_PAGES}`;
		const seen = await wholePage(path, name);
		expect(
			seen.title.trim() !== "" && seen.quotes === 1,
			told`${name} shows no item`,
			path,
		);
	}
	for (const [at, path] of spaced(towns, TOWN_PAGES).entries()) {
		const name = told`town page ${at + 1} of ${TOWN_PAGES}`;
		const seen = await wholePage(path, name);
		expect(seen.title.trim() !== "", told`${name} shows no town`, path);
	}
	return home;
}

export async function checkRobotsAndHttp(
	{ expect, ours }: CheckCallbacks,
	opts: {
		preview: boolean;
		onDomain: boolean;
		local: boolean;
		get: (path: string, name: Line) => Promise<Answer>;
		ask: (from: string, path: string, name: Line) => Promise<Answer>;
	},
) {
	const robots = await opts.get("/robots.txt", word("/robots.txt"));
	ours(robots);
	expect(
		robots.status === 200 &&
			robots.body ===
				(opts.preview ? "User-agent: *\nDisallow: /\n" : file("robots.txt")),
		told`/robots.txt is not the ${opts.preview ? told`closed` : told`public`} policy (${robots.status})`,
	);
	const http = opts.onDomain ? plainAddress(opts.local) : undefined;
	if (http) {
		const plain = await opts.ask(http, "/?kind=decision", told`http://`);
		expect(
			plain.status >= 301 &&
				plain.status <= 308 &&
				plain.headers.get("location") === `${ORIGIN}/?kind=decision`,
			told`http:// answered ${plain.status}, not a redirect to https`,
		);
	}
}

export function plainAddress(local: boolean) {
	if (!local) return `http://${HOSTNAME}`;
	const played = process.env.PLAIN_ORIGIN ?? "";
	return /^http:\/\/127\.0\.0\.1:\d+$/.test(played) ? played : undefined;
}

const pause = (local: boolean, remoteMs = 10_000) =>
	new Promise((resolve) => setTimeout(resolve, local ? 250 : remoteMs));

const nap = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function waitForCommit(opts: {
	local: boolean;
	expected: string;
	label: Line;
	commitLabel: () => Line;
	get: (path: string, name: Line) => Promise<Answer>;
}) {
	const deadline = Date.now() + (opts.local ? 4_000 : 6 * 60_000);
	for (;;) {
		let seen: Line;
		try {
			const health = await opts.get("/api/health", word("/api/health"));
			const said = health.headers.get("x-commit-sha");
			if (said === opts.expected) return;
			seen = told`HTTP ${health.status}, ${said ? commit(said) : told`not the docket`}`;
		} catch (error) {
			seen = told`no answer (${classOf(error)})`;
		}
		if (Date.now() > deadline)
			return fail`${opts.label} never answered ${opts.commitLabel()} (last: ${seen}).`;
		say(told`waiting for ${opts.commitLabel()} at ${opts.label}: ${seen}`);
		await pause(opts.local);
	}
}

export async function runSettledCheck(opts: {
	local: boolean;
	preview: boolean;
	onDomain: boolean;
	label: Line;
	block: Line;
	commitLabel: () => Line;
	problems: () => Promise<Line[]>;
	getLabyrinth: () => number;
}) {
	const localMs = Number(process.env.STACK_SETTLE_LOCAL_MS) || 1_000;
	const deadline = Date.now() + (opts.local ? localMs : 5 * 60_000);
	let remoteMs = 10_000;
	for (;;) {
		const found = await opts.problems().catch((error: unknown) => {
			keep(error instanceof Error ? error.stack : error);
			return [
				error instanceof Told
					? error.line
					: told`no answer (${classOf(error)})`,
			];
		});
		if (found.length === 0) break;
		if (Date.now() > deadline)
			return fail`${opts.label} is not right:${list(
				found.slice(0, 40).map((line) => told`\n- ${line}`),
				told``,
			)}${found.length > 40 ? told`\n- and ${found.length - 40} more` : told``}`;
		say(told`not settled yet: ${list(found.slice(0, 5), told`; `)}`);
		await nap(
			Math.max(
				0,
				Math.min(opts.local ? 20_000 : remoteMs, deadline - Date.now()),
			),
		);
		remoteMs = Math.min(remoteMs + 5_000, 30_000);
	}
	const labyrinth = opts.getLabyrinth();
	if (labyrinth)
		say(
			told`note: the zone added its hidden crawler link to ${labyrinth} pages`,
		);
	say(
		told`${opts.label} serves ${opts.commitLabel()}: every page, the sitemap, the data, the filters, robots, the static files, the limit and the headers are right; ${
			opts.preview
				? told`nobody without the token gets in`
				: opts.onDomain
					? told`the zone still blocks ${opts.block}`
					: told`nothing is under ${opts.block}`
		}; no cookie${opts.preview ? told` but Access's own` : told``} and nothing of the old app's vendors.`,
	);
}
