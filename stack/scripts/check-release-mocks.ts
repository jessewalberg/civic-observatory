import { OLD_FUNCTIONS, ORIGIN } from "../src/lib/site";
import type { BuiltWorker } from "./built-worker";
import {
	ACCOUNT,
	type Asked,
	type Breaks,
	EMAIL,
	fromWorker,
	json,
	listen,
	OTHER_ACCOUNT,
	PROSE,
	TOKEN,
	TOKEN_ID,
} from "./check-release-harness";
import type { Scenario, State } from "./check-release-types";

const cfOk = (result: unknown) =>
	json(200, { success: true, errors: [], messages: [PROSE], result });
const cfRefuse = (code: number, message: string, is = 400) =>
	json(is, {
		success: false,
		errors: [
			{
				code,
				message: `${message}: ${PROSE} (account ${ACCOUNT}, ${EMAIL}, token ${TOKEN_ID})`,
				error_chain: [{ code: 1, message: PROSE }],
			},
			{ code: PROSE, message: PROSE },
		],
		messages: [PROSE],
	});

export function startCloudflare(scenario: Scenario, state: State) {
	return listen(async (asked) => {
		const path = new URL(asked.path, "http://stand-in").pathname.replace(
			"/client/v4",
			"",
		);
		if (scenario.refused || asked.headers.authorization !== `Bearer ${TOKEN}`)
			return cfRefuse(10000, "Authentication error", 403);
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
		if (asked.method === "GET" && path === "/accounts")
			return cfOk([
				{ id: ACCOUNT, name: EMAIL },
				...(scenario.twoAccounts ? [{ id: OTHER_ACCOUNT }] : []),
			]);
		state.wrong.push(`${asked.method} ${path}`);
		return cfRefuse(7003, "unexpected call", 404);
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
		if (scenario.block === "down")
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
		return broken(scenario.liveBreaks)(asked);
	});
}

function startAlchemyOrigin(scenario: Scenario, state: State) {
	return listen(async (asked) => {
		const apply = JSON.parse(asked.body.toString()) as Record<
			string,
			string
		> & {
			arguments: string[];
		};
		state.events.push("apply");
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
		if (scenario.failedApply)
			return json(500, { error: `the apply failed for ${ACCOUNT}: ${PROSE}` });
		return json(200, { done: "apply" });
	});
}

export async function startOrigins(
	worker: BuiltWorker,
	scenario: Scenario,
	state: State,
) {
	const live = await startLiveOrigin(worker, scenario, state);
	const plain = await listen(async () => ({
		status: 308,
		headers: { Location: `${ORIGIN}/?kind=decision` },
		body: "",
	}));
	const alchemy = await startAlchemyOrigin(scenario, state);
	return { live, plain, alchemy };
}
