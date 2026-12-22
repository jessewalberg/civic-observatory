import { OLD_FUNCTIONS, ORIGIN } from "../src/lib/site";
import type { BuiltWorker } from "./built-worker";
import {
	ACCOUNT,
	type Asked,
	ATTACHMENT,
	type Breaks,
	DATABASE,
	docket,
	EMAIL,
	fromWorker,
	GITHUB_TOKEN,
	HEAD,
	HOST,
	json,
	LEAST,
	listen,
	NEW,
	OTHER_ACCOUNT,
	PROSE,
	type Reply,
	SUBDOMAIN,
	TOKEN,
	TOKEN_ID,
	ZONE,
} from "./check-release-harness";
import {
	type Job,
	jobOf,
	type Past,
	recordOf,
	type Scenario,
	type State,
	safeCheck,
} from "./check-release-types";

const cfOk = (result: unknown) =>
	json(200, { success: true, errors: [], messages: [PROSE], result });
const cfRefuse = (code: number, message: string, is = 400) =>
	json(is, {
		success: false,
		errors: [
			{
				code,
				message: `${message}: ${PROSE} (account ${ACCOUNT}, ${EMAIL}, token ${TOKEN_ID}, ${NEW}.${SUBDOMAIN}.workers.dev)`,
				error_chain: [{ code: 1, message: PROSE }],
			},
			{ code: PROSE, message: PROSE },
		],
		messages: [PROSE],
	});

async function handleDomainPut(
	to: string,
	asked: Asked,
	scenario: Scenario,
	state: State,
): Promise<Reply> {
	const expected = JSON.stringify({
		override_scope: false,
		override_existing_origin: true,
		override_existing_dns_record: false,
		origins: [{ hostname: HOST, zone_id: ZONE }],
	});
	if (asked.body.toString() !== expected)
		state.wrong.push(`body ${asked.body.toString()}`);
	if (!state.workers.has(to)) return cfRefuse(10007, "no such Worker", 404);
	if (to === NEW && scenario.moveRefused)
		return cfRefuse(100116, "already in use by other custom domain", 409);
	const way = to === NEW ? "move" : "give-back";
	if (
		scenario.lateCalls === way ||
		(scenario.lateCalls === `first ${way}` && !state.late.includes(to))
	) {
		if (!state.late.includes(to)) state.late.push(to);
		return cfRefuse(10001, "late", 503);
	}
	state.staleHolder = state.holder;
	state.stale = to === NEW ? (scenario.listingLag ?? 0) : 0;
	state.holder = to;
	if (to === NEW) state.moved = true;
	state.events.push(`domain to ${to === NEW ? "new" : "old"}`);
	safeCheck(state);
	if (to === NEW && scenario.cancelIn === "move") {
		state.interrupted = true;
		setTimeout(() => state.killStep?.(), 50);
		await new Promise((resolve_) => setTimeout(resolve_, 2_000));
	}
	return cfOk(null);
}

function handleCloudflareGet(
	path: string,
	scenario: Scenario,
	state: State,
): Reply | undefined {
	if (path === "/accounts")
		return cfOk([
			{ id: ACCOUNT, name: EMAIL },
			...(scenario.twoAccounts ? [{ id: OTHER_ACCOUNT }] : []),
		]);
	if (path === "/zones")
		return cfOk([
			{
				id: ZONE,
				account: { id: scenario.zoneElsewhere ? OTHER_ACCOUNT : ACCOUNT },
			},
		]);
	if (path === `/accounts/${ACCOUNT}/workers/subdomain`)
		return cfOk({ subdomain: scenario.subdomain ?? SUBDOMAIN });
	if (path === `/accounts/${ACCOUNT}/workers/domains`) {
		const lagging = state.stale > 0;
		if (lagging) state.stale -= 1;
		const service = lagging ? state.staleHolder : state.holder;
		const held = {
			id: ATTACHMENT,
			hostname: HOST,
			service,
			zone_id: ZONE,
			zone_name: PROSE,
			environment: PROSE,
		};
		return cfOk(service ? (scenario.heldTwice ? [held, held] : [held]) : []);
	}
	const settings =
		/^\/accounts\/acc0+(?:acc0)*\/workers\/scripts\/([\w-]+)\/settings$/.exec(
			path,
		);
	if (settings)
		return state.workers.has(settings[1] ?? "")
			? cfOk({ bindings: [{ type: "d1", name: "DB", id: DATABASE }] })
			: cfRefuse(10007, "This Worker does not exist", 404);
	return undefined;
}

export function startCloudflare(scenario: Scenario, state: State) {
	return listen(async (asked) => {
		const path = new URL(asked.path, "http://stand-in").pathname.replace(
			"/client/v4",
			"",
		);
		if (scenario.refused || asked.headers.authorization !== `Bearer ${TOKEN}`)
			return cfRefuse(10000, "Authentication error", 403);
		if (state.gaveBack && state.hiccups > 0) {
			state.hiccups -= 1;
			return cfRefuse(10001, "hiccup", 503);
		}
		const said = scenario.answers;
		if (said?.to.test(`${asked.method} ${path}`)) {
			if ("result" in said) return cfOk(said.result);
			return said.html
				? {
						status: said.status,
						headers: { "Content-Type": "text/html", "x-vrooplex": PROSE },
						body: `<html><title>${PROSE}</title>${PROSE}</html>`,
					}
				: cfRefuse(10042, "as asked", said.status);
		}
		if (
			/rulesets|firewall|dns_records|\/settings\/(?!$)|filters|access/.test(
				path,
			)
		)
			state.wrong.push(
				`a call that is not the release's: ${asked.method} ${path}`,
			);
		if (asked.method === "GET") {
			const reply = handleCloudflareGet(path, scenario, state);
			if (reply) return reply;
		}
		const records = new RegExp(
			`^/accounts/${ACCOUNT}/workers/scripts/([\\w-]+)/domains/records$`,
		).exec(path);
		if (asked.method === "PUT" && records?.[1])
			return handleDomainPut(records[1], asked, scenario, state);
		if (
			asked.method === "PUT" &&
			path === `/accounts/${ACCOUNT}/workers/domains`
		) {
			const to = JSON.parse(asked.body.toString()) as Record<string, string>;
			if (
				state.holder ||
				to.hostname !== HOST ||
				to.zone_id !== ZONE ||
				!to.service
			)
				return cfRefuse(100116, "already in use by other custom domain", 409);
			state.holder = to.service;
			state.events.push(
				`domain attached to ${to.service === NEW ? "new" : "old"}`,
			);
			safeCheck(state);
			return cfOk({ id: ATTACHMENT, ...to });
		}
		state.wrong.push(`${asked.method} ${path}`);
		return cfRefuse(7003, "unexpected call", 404);
	});
}

function buildGithubAll(scenario: Scenario) {
	const others = scenario.otherRuns ?? [];
	const own = (scenario.finishedRuns ?? 0) + others.length + 1;
	return [
		{
			id: 1001,
			run_number: own,
			attempts: [...(scenario.earlierAttempts ?? []), { ends: null, ago: 0 }],
			listed: !scenario.byHandRead,
		},
		...others.map((attempts, i) => ({
			id: 900 - i,
			run_number: own - 1 - i,
			attempts,
			listed: !scenario.unlisted?.includes(i),
		})),
	];
}

function githubPage(url: URL, name: string, entries: object[], short?: string) {
	const size = Number(url.searchParams.get("per_page"));
	const from = (Number(url.searchParams.get("page")) - 1) * size;
	const cut = short === "cut short";
	const end = cut
		? 1
		: short === "without its second page"
			? size
			: Number.POSITIVE_INFINITY;
	return json(200, {
		total_count: entries.length + (cut && entries.length < 2 ? 1 : 0),
		[name]: entries.slice(from, Math.min(from + size, end)),
	});
}

function handleGithubRunsList(
	url: URL,
	scenario: Scenario,
	all: ReturnType<typeof buildGithubAll>,
) {
	const runOf = (
		{ id, run_number, attempts }: (typeof all)[number],
		attempt = attempts.length,
	) => ({
		id,
		run_number,
		run_attempt: attempt,
		...recordOf(attempts[attempt - 1] as Past),
	});
	if (url.searchParams.get("status") === "success")
		return json(200, {
			total_count: scenario.finishedRuns ?? 0,
			workflow_runs: Array.from(
				{ length: scenario.finishedRuns ?? 0 },
				(_, i) => ({
					id: 700 + i,
					run_number:
						scenario.successes === "unnumbered"
							? undefined
							: scenario.successes === "before the first"
								? -i
								: i + 1,
				}),
			).slice(0, scenario.successes === "unlisted" ? 0 : 100),
		});
	const listed = all.filter((run) => run.listed);
	return githubPage(
		url,
		"workflow_runs",
		scenario.list === "empty"
			? []
			: listed.map((run) =>
					runOf(run, scenario.list === "lags" ? 1 : undefined),
				),
		scenario.list,
	);
}

export function startGithub(job: Job, scenario: Scenario, state: State) {
	return listen(async (asked) => {
		const url = new URL(asked.path, "http://stand-in");
		const path = url.pathname.replace(
			"/repos/jessewalberg/civic-observatory/actions",
			"",
		);
		if (state.githubHiccups > 0) {
			state.githubHiccups -= 1;
			return json(503, { message: PROSE, documentation_url: PROSE });
		}
		const said = scenario.githubAnswers;
		if (said?.to.test(path))
			return said.html
				? {
						status: said.status,
						headers: { "Content-Type": "text/html" },
						body: `<html>${PROSE}</html>`,
					}
				: json(said.status, { message: PROSE, errors: [{ message: PROSE }] });
		const allowed =
			asked.method === "GET" &&
			asked.headers.authorization === `Bearer ${GITHUB_TOKEN}`;
		const all = buildGithubAll(scenario);
		if (
			allowed &&
			path === "/workflows/production.yml/runs" &&
			url.searchParams.get("branch") === "main" &&
			url.searchParams.get("event") === "push" &&
			/^>=2026-/.test(url.searchParams.get("created") ?? "")
		)
			return handleGithubRunsList(url, scenario, all);
		const [, id, , attempt, jobs] =
			/^\/runs\/(\d+)(\/attempts\/(\d+)(\/jobs)?)?$/.exec(path) ?? [];
		const run = all.find((one) => one.id === Number(id));
		const past = run?.attempts[Number(attempt ?? run.attempts.length) - 1];
		if (allowed && run && past) {
			if (!jobs)
				return json(200, {
					id: run.id,
					run_number: run.run_number,
					run_attempt: attempt ? Number(attempt) : run.attempts.length,
					...recordOf(past),
				});
			if (scenario.jobsList === "unreadable") return json(200, { jobs: [] });
			return githubPage(
				url,
				"jobs",
				[{ id: run.id * 10, ...jobOf(job, past) }],
				scenario.jobsList,
			);
		}
		state.wrong.push(`GitHub ${asked.path}`);
		return json(404, {});
	});
}

function startDevOrigin(worker: BuiltWorker, scenario: Scenario, state: State) {
	const gone: Reply = { status: 404, headers: {}, body: "" };
	const notYet = scenario.loadAfter ?? 2;
	return listen(async (asked) => {
		if (!state.devOn) return gone;
		const baseReply = await fromWorker(worker, asked);
		const reply = scenario.devBreaks
			? scenario.devBreaks(asked.path, baseReply, asked.method)
			: baseReply;
		if (asked.path !== "/api/health") return reply;
		state.asks += 1;
		const said = (change: object | null) =>
			docket(change as Record<string, unknown> | null)(
				asked.path,
				reply,
				asked.method,
			);
		if (scenario.cancelIn === "wait" && state.asks === 2) {
			state.interrupted = true;
			setTimeout(() => state.killStep?.(), 20);
		}
		if (notYet === "never" || scenario.cancelIn === "wait") return said(null);
		if (notYet === "too few") return said({ items: LEAST - 1 });
		if (notYet === "half stated") return said({ towns: 0 });
		if (notYet === "another's report")
			return {
				...reply,
				body: reply.body.toString().replace(HEAD, "5".repeat(40)),
			};
		if (notYet === "of another commit")
			return {
				...reply,
				headers: { ...reply.headers, "x-commit-sha": "5".repeat(40) },
			};
		if (state.asks === 1) return gone;
		if (state.asks <= notYet) return said(null);
		return scenario.loadedAgain === "before the move" && state.asks > notYet + 1
			? said({ release: 2 })
			: reply;
	});
}

function startLiveOrigin(
	worker: BuiltWorker,
	scenario: Scenario,
	state: State,
) {
	const broken = (breaks: Breaks | undefined) => async (asked: Asked) => {
		const reply = await fromWorker(worker, asked);
		return breaks ? breaks(asked.path, reply, asked.method) : reply;
	};
	return listen(async (asked) => {
		if (
			scenario.block === "down" ||
			(state.gaveBack && scenario.downAtGiveBack)
		)
			return { status: 522, headers: {}, body: "" };
		if (scenario.challenged)
			return {
				status: 403,
				headers: { "cf-mitigated": "challenge" },
				body: "",
			};
		if (asked.path.startsWith(OLD_FUNCTIONS)) {
			if (scenario.block === "challenges the old path")
				return {
					status: 403,
					headers: { "cf-mitigated": "challenge" },
					body: "",
				};
			if (state.block) return { status: 403, headers: {}, body: "blocked" };
		}
		if (state.holder === NEW) {
			const reply = await broken(scenario.liveBreaks)(asked);
			return scenario.loadedAgain === "after the move" &&
				asked.path === "/api/health"
				? docket({ release: 2 })(asked.path, reply, asked.method)
				: reply;
		}
		if (!state.holder) return { status: 530, headers: {}, body: "" };
		return {
			status: 200,
			headers: { "Content-Type": "text/html", "x-vrooplex": PROSE },
			body: `<html>the old app ${PROSE}</html>`,
		};
	});
}

function startAlchemyOrigin(scenario: Scenario, state: State) {
	let applies = 0;
	return listen(async (asked) => {
		const apply = JSON.parse(asked.body.toString()) as Record<
			string,
			string
		> & {
			arguments: string[];
		};
		applies += 1;
		state.events.push(`apply ${apply.declared}`);
		if (
			apply.token !== TOKEN ||
			apply.account !== ACCOUNT ||
			apply.arguments.join(" ") !==
				"deploy --stage production --profile civic-docket-production-ci --config alchemy.run.ts --yes"
		)
			return json(400, {
				error: `not the job's apply: ${apply.arguments.join(" ")}`,
			});
		if (scenario.cancelIn === "apply") {
			state.interrupted = true;
			setTimeout(() => state.killStep?.(), 50);
			await new Promise((resolve_) => setTimeout(resolve_, 1_000));
		}
		if (scenario.failedApply === applies)
			return json(500, { error: `the apply failed for ${ACCOUNT}: ${PROSE}` });
		state.workers.add(NEW);
		state.devOn = apply.declared === "unmanaged";
		if (apply.declared === "managed" && state.holder !== NEW)
			return json(409, {
				error: "Alchemy refuses a hostname another Worker holds",
			});
		return json(200, { done: apply.declared });
	});
}

export async function startOrigins(
	worker: BuiltWorker,
	scenario: Scenario,
	state: State,
) {
	const dev = await startDevOrigin(worker, scenario, state);
	const live = await startLiveOrigin(worker, scenario, state);
	const plain = await listen(async () => ({
		status: 308,
		headers: { Location: `${ORIGIN}/?kind=decision` },
		body: "",
	}));
	const alchemy = await startAlchemyOrigin(scenario, state);
	return { dev, live, plain, alchemy };
}
