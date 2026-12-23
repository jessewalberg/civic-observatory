import { OLD_FUNCTIONS, ORIGIN } from "../src/lib/site";
import type { BuiltWorker } from "./built-worker";
import {
	ACCESS_COOKIE,
	at,
	type Breaks,
	type Case,
	docket,
	fromWorker,
	HEAD,
	header,
	LEAST,
	listen,
	status,
	text,
} from "./check-release-harness";
import {
	buildRedGroupA,
	emptied,
	ITEM,
	LABYRINTH,
	OLD_CALL,
} from "./check-release-red-a";
import { buildRedGroupB } from "./check-release-red-b";
import { type BundleFile, enlarged, readBundleFile } from "./harness";

const SETTLE_WITHIN_MS = 10_000;

export { previewCases } from "./check-release-preview";
export { CALL } from "./check-release-red-a";

const both =
	(first: Breaks, second: Breaks): Breaks =>
	(path, reply, method) =>
		second(path, first(path, reply, method), method);

function buildGreenProductionCases(
	through: (breaks: Breaks) => () => Promise<string>,
	same: Breaks,
	blocked: Breaks,
	plain: string,
	expectEnv: Record<string, string>,
): Case[] {
	const BUILT =
		"passes on the Worker as Alchemy builds it, on more than 300 items, bound as";
	const before = { mode: "cutover", where: "workers.dev", env: expectEnv };
	const domain = { where: ORIGIN, env: { PLAIN_ORIGIN: plain, ...expectEnv } };
	return [
		{
			...before,
			name: `check-production cutover (before the move): ${BUILT} production`,
			url: through(same),
			says: `nothing is under ${OLD_FUNCTIONS}`,
			passes: true,
		},
		{
			...domain,
			name: `check-production cutover (on the domain): ${BUILT} production, behind the zone's block`,
			mode: "cutover",
			url: through(blocked),
			says: `the zone still blocks ${OLD_FUNCTIONS}`,
			passes: true,
		},
		{
			...domain,
			env: { PLAIN_ORIGIN: plain },
			name: "check-production release: passes with another release of the data",
			mode: "release",
			url: through(both(blocked, docket({ release: 7 }))),
			says: "the zone still blocks",
			passes: true,
		},
		{
			...domain,
			env: { PLAIN_ORIGIN: plain },
			name: "check-production release: passes with sign-up open",
			mode: "release",
			url: through(
				both(
					blocked,
					at("/api/health", text('"signup":"closed"', '"signup":"open"')),
				),
			),
			says: "the zone still blocks",
			passes: true,
		},
		{
			...before,
			name: "check-production: passes with the zone's hidden crawler link, and says so",
			url: through(at(ITEM, text("</body>", `${LABYRINTH}</body>`))),
			says: "note: the zone added its hidden crawler link to 10 pages",
			passes: true,
		},
		{
			...before,
			name: "check-production: passes with that link right after the body's start, where it was seen",
			url: through(at("/terms", text(/<body[^>]*>/, `$&${LABYRINTH}`))),
			says: "note: the zone added its hidden crawler link to 1 pages",
			passes: true,
		},
		{
			...before,
			name: "check-production: passes with a town's clerk in a page's own text",
			url: through(
				at(
					ITEM,
					text(
						"</main>",
						"<p>Filed with the Town Clerk: https://town.example/town_clerk.com_minutes</p></main>",
					),
				),
			),
			says: "nothing of the old app's vendors",
			passes: true,
		},
	];
}

function buildReachableAndCliCases(
	through: (breaks: Breaks) => () => Promise<string>,
	same: Breaks,
	blocked: Breaks,
	domain: { where: string; env: Record<string, string> },
): Case[] {
	return [
		{
			...domain,
			name: "check-production reachable: passes when the zone answers this machine and blocks",
			mode: "reachable",
			url: through(blocked),
			says: "answers this machine: 200; the zone blocks",
			passes: true,
		},
		{
			...domain,
			name: "check-production reachable: fails when the zone challenges this machine",
			mode: "reachable",
			url: () =>
				listen(async () => ({
					status: 403,
					headers: { "cf-mitigated": "challenge" },
					body: "",
				})),
			says: "Nothing was moved",
		},
		{
			...domain,
			name: "check-production reachable: fails when the block is gone",
			mode: "reachable",
			url: through(same),
			says: "the zone's block is gone. Nothing was moved.",
		},
		...(
			[
				["a mode there is not", ORIGIN, "later", "The last argument is"],
				[
					"the new Worker's address after the move",
					"workers.dev",
					"release",
					"The last argument is",
				],
				[
					"another site",
					"https://vrooplex.example",
					"release",
					"Use: bun scripts/check-production.ts",
				],
			] as const
		).map(
			([name, where, mode, says]): Case => ({
				name: `check-production refuses ${name}`,
				where,
				mode,
				url: through(same),
				says,
			}),
		),
	];
}

function buildDomainAndCliCases(
	through: (breaks: Breaks) => () => Promise<string>,
	same: Breaks,
	blocked: Breaks,
	plain: string,
	served: string,
	expectEnv: Record<string, string>,
): Case[] {
	const domain = { where: ORIGIN, env: { PLAIN_ORIGIN: plain, ...expectEnv } };
	const domainRed: [string, string, Breaks, Record<string, string>][] = [
		["the zone's block is gone", "THE ZONE'S BLOCK IS GONE", same, {}],
		[
			"the Worker itself answers 403 where the block was",
			"THE ZONE'S BLOCK IS GONE",
			at(OLD_CALL, () => ({
				status: 403,
				headers: { "x-commit-sha": HEAD },
				body: "",
			})),
			{},
		],
		[
			"the zone challenges where it blocked",
			"or is not what answers",
			at(OLD_CALL, () => ({
				status: 403,
				headers: { "cf-mitigated": "challenge" },
				body: "",
			})),
			{},
		],
		[
			"every page sets Access's cookie",
			"/api/health: sets a cookie",
			both(blocked, (_, reply) => ({
				...reply,
				...header("set-cookie", ACCESS_COOKIE)(reply),
			})),
			{},
		],
		[
			"plain http is served",
			"http:// answered 200, not a redirect",
			blocked,
			{ PLAIN_ORIGIN: served },
		],
	];
	return [
		...domainRed.flatMap(([name, says, breaks, env]): Case[] =>
			["cutover", "release"].map((mode) => ({
				...domain,
				env: { ...domain.env, ...env },
				name: `check-production ${mode} on the domain fails when ${name}`,
				mode,
				url: through(breaks),
				says,
			})),
		),
		...buildReachableAndCliCases(through, same, blocked, domain),
	];
}

export async function productionCases(
	worker: () => BuiltWorker,
	items: number,
): Promise<Case[]> {
	const through = (breaks: Breaks) => () =>
		listen(async (asked) =>
			breaks(
				asked.path,
				await fromWorker(worker(), asked),
				asked.method,
				asked.headers.accept as string,
			),
		);
	const same: Breaks = (_, reply) => reply;
	const blocked: Breaks = at(OLD_CALL, () => ({
		status: 403,
		headers: {},
		body: "blocked",
	}));
	const plain = await listen(async () => ({
		status: 308,
		headers: { Location: `${ORIGIN}/?kind=decision` },
		body: "",
	}));
	const served = await listen(async () => ({
		status: 200,
		headers: {},
		body: "",
	}));
	const towns = readBundleFile().towns.length;
	const expectEnv = { EXPECT_DOCKET: `1:${items}:${towns}` };
	const large = enlarged(readBundleFile(), LEAST);
	const small = `/item/${large.items.map(({ id }) => id).sort()[5]}`;
	const smallAt = 4 + large.towns.length + 6;
	const ofKind = large.items.filter(
		({ kind }) => kind === "application",
	).length;
	const oneHead =
		(code: number): Breaks =>
		(path, reply, method) =>
			method === "HEAD" && path === small ? { ...reply, status: code } : reply;
	const red = [
		...buildRedGroupA(items, towns, ofKind, smallAt, same, oneHead),
		...buildRedGroupB(small, smallAt, blocked),
	];
	const before = { mode: "cutover", where: "workers.dev", env: expectEnv };
	return [
		...buildGreenProductionCases(through, same, blocked, plain, expectEnv),
		...red.map(
			([name, says, breaks, env = expectEnv]): Case => ({
				...before,
				name: `check-production fails when ${name}`,
				url: through(breaks),
				env,
				says,
			}),
		),
		...settleCases(before, through, small, smallAt, expectEnv),
		...buildDomainAndCliCases(through, same, blocked, plain, served, expectEnv),
	];
}

export const OTHER_DATA: {
	name: string;
	data: () => BundleFile;
	red: [string, string, Breaks][];
}[] = [
	{
		name: "a release of applications alone",
		data: () => {
			const all = enlarged(readBundleFile(), LEAST);
			for (const item of all.items) item.kind = "application";
			return all;
		},
		red: [
			[
				"its applications show nothing",
				"the lists of every kind hold 0 items in all",
				at("/?kind=application", emptied),
			],
			[
				"a kind that has none does not say so",
				"the list of kind decision shows neither items nor that there are none",
				at("/?kind=decision", text("No items match.", "")),
			],
			[
				"a kind that has none answers 500",
				"the list of kind decision answered 500",
				at("/?kind=decision", status(500)),
			],
		],
	},
	{
		name: "a release in which every kind, board and town has items",
		data: () => {
			const all = enlarged(readBundleFile(), LEAST);
			const busy = new Set(all.items.map(({ town }) => town));
			all.towns = all.towns.filter((town) => busy.has(town));
			all.sources = all.sources.filter(({ town }) => busy.has(town));
			all.meetings = all.meetings.filter(({ town }) => busy.has(town));
			return all;
		},
		red: [
			[
				"a kind in a town that has none does not say so",
				"shows neither items nor that there are none",
				at(/^\/\?town=[a-z-]+&kind=/, text("No items match.", "")),
			],
		],
	},
];

export function dataCases(
	worker: () => BuiltWorker,
	name: string,
	bundle: BundleFile,
	red: [string, string, Breaks][],
): Case[] {
	const common = {
		mode: "cutover",
		where: "workers.dev",
		env: { EXPECT_DOCKET: `1:${bundle.items.length}:${bundle.towns.length}` },
	};
	const through = (breaks: Breaks) => () =>
		listen(async (asked) =>
			breaks(asked.path, await fromWorker(worker(), asked), asked.method),
		);
	return [
		{
			...common,
			name: `check-production: passes on ${name}`,
			url: through((_, reply) => reply),
			says: "the filters, robots",
			passes: true,
		},
		...red.map(
			([what, says, breaks]): Case => ({
				...common,
				name: `check-production fails on ${name} when ${what}`,
				url: through(breaks),
				says,
			}),
		),
	];
}

function settleCases(
	before: { mode: string; where: string },
	through: (breaks: Breaks) => () => Promise<string>,
	small: string,
	smallAt: number,
	expectEnv: Record<string, string>,
): Case[] {
	const stale: Breaks = (path, reply, method) =>
		method === "HEAD" && path === small
			? { ...reply, ...header("x-commit-sha", "6".repeat(40))(reply) }
			: reply;
	const slowFirst = (): Breaks => {
		let slow = true;
		return (path, reply, method, accept) => {
			const answer = stale(path, reply, method, accept);
			if (!slow || path !== "/sitemap.xml") return answer;
			slow = false;
			return { ...answer, delayMs: 1_050 };
		};
	};
	const name =
		"check-production gives up at its deadline when a page that is not read whole names another commit";
	return [
		["", 4_000, stale],
		[" after a first round that outlasts the plain window", 5_000, slowFirst()],
	].map(([how, window, breaks]) => ({
		...before,
		name: `${name}${how}`,
		url: through(breaks as Breaks),
		env: { ...expectEnv, STACK_SETTLE_LOCAL_MS: String(window) },
		says: `page ${smallAt} of the sitemap: x-commit-sha is another commit`,
		within: SETTLE_WITHIN_MS,
	}));
}
