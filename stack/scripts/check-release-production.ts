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
	(path, reply, method, accept) =>
		second(path, first(path, reply, method, accept), method, accept);

function buildGreenProductionCases(
	through: (breaks: Breaks) => () => Promise<string>,
	blocked: Breaks,
	plain: string,
): Case[] {
	const BUILT =
		"passes on the Worker as Alchemy builds it, on more than 300 items, bound as";
	const domain = {
		mode: "release",
		where: ORIGIN,
		env: { PLAIN_ORIGIN: plain },
	};
	const onTheDomain = (breaks: Breaks) => through(both(blocked, breaks));
	return [
		{
			...domain,
			name: `check-production release: ${BUILT} production, behind the zone's block`,
			url: through(blocked),
			says: `the zone still blocks ${OLD_FUNCTIONS}`,
			passes: true,
		},
		{
			...domain,
			name: "check-production release: passes with another release of the data",
			url: through(both(blocked, docket({ release: 7 }))),
			says: "the zone still blocks",
			passes: true,
		},
		{
			...domain,
			name: "check-production release: passes with sign-up open",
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
			...domain,
			name: "check-production: passes with the zone's hidden crawler link, and says so",
			url: onTheDomain(at(ITEM, text("</body>", `${LABYRINTH}</body>`))),
			says: "note: the zone added its hidden crawler link to 10 pages",
			passes: true,
		},
		{
			...domain,
			name: "check-production: passes with that link right after the body's start, where it was seen",
			url: onTheDomain(at("/terms", text(/<body[^>]*>/, `$&${LABYRINTH}`))),
			says: "note: the zone added its hidden crawler link to 1 pages",
			passes: true,
		},
		{
			...domain,
			name: "check-production: passes with a town's clerk in a page's own text",
			url: onTheDomain(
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

function buildCliCases(
	through: (breaks: Breaks) => () => Promise<string>,
	same: Breaks,
): Case[] {
	return (
		[
			["a mode there is not", ORIGIN, "later", "The last argument is"],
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
	);
}

function buildDomainAndCliCases(
	through: (breaks: Breaks) => () => Promise<string>,
	same: Breaks,
	blocked: Breaks,
	plain: string,
	served: string,
): Case[] {
	const domain = {
		mode: "release",
		where: ORIGIN,
		env: { PLAIN_ORIGIN: plain },
	};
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
		...domainRed.map(
			([name, says, breaks, env]): Case => ({
				...domain,
				env: { ...domain.env, ...env },
				name: `check-production release on the domain fails when ${name}`,
				url: through(breaks),
				says,
			}),
		),
		...buildCliCases(through, same),
	];
}

const plainOrigin = () =>
	listen(async () => ({
		status: 308,
		headers: { Location: `${ORIGIN}/?kind=decision` },
		body: "",
	}));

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
	const plain = await plainOrigin();
	const served = await listen(async () => ({
		status: 200,
		headers: {},
		body: "",
	}));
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
		...buildRedGroupA(items, ofKind, smallAt, oneHead),
		...buildRedGroupB(small, smallAt),
	];
	const domain = {
		mode: "release",
		where: ORIGIN,
		env: { PLAIN_ORIGIN: plain },
	};
	return [
		...buildGreenProductionCases(through, blocked, plain),
		...red.map(
			([name, says, breaks, env = {}]): Case => ({
				...domain,
				name: `check-production fails when ${name}`,
				url: through(both(blocked, breaks)),
				env: { ...domain.env, ...env },
				says,
			}),
		),
		...settleCases(domain, through, blocked, small, smallAt),
		...buildDomainAndCliCases(through, same, blocked, plain, served),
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

export async function dataCases(
	worker: () => BuiltWorker,
	name: string,
	red: [string, string, Breaks][],
): Promise<Case[]> {
	const plain = await plainOrigin();
	const common = {
		mode: "release",
		where: ORIGIN,
		env: { PLAIN_ORIGIN: plain },
	};
	const blocked: Breaks = at(OLD_CALL, () => ({
		status: 403,
		headers: {},
		body: "blocked",
	}));
	const through = (breaks: Breaks) => () =>
		listen(async (asked) =>
			both(blocked, breaks)(
				asked.path,
				await fromWorker(worker(), asked),
				asked.method,
			),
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
	domain: { mode: string; where: string; env: Record<string, string> },
	through: (breaks: Breaks) => () => Promise<string>,
	blocked: Breaks,
	small: string,
	smallAt: number,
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
		...domain,
		name: `${name}${how}`,
		url: through(both(blocked, breaks as Breaks)),
		env: { ...domain.env, STACK_SETTLE_LOCAL_MS: String(window) },
		says: `page ${smallAt} of the sitemap: x-commit-sha is another commit`,
		within: SETTLE_WITHIN_MS,
	}));
}
