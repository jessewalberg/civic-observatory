import { randomUUID } from "node:crypto";
import {
	cpSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { BuiltWorker } from "./built-worker";
import {
	check,
	HEAD,
	PRIVATE,
	root,
	start,
	strangeWords,
	TOKEN,
} from "./check-release-harness";
import { startCloudflare, startOrigins } from "./check-release-mocks";
import {
	CLI,
	type Job,
	type Scenario,
	type State,
	type Step,
} from "./check-release-types";

export type { Job, Scenario, Workflow } from "./check-release-types";

function makeEvaluator(
	stepOutputs: Record<string, Record<string, string>>,
	outcomes: Record<string, string>,
	getFlags: () => { failed: boolean; cancelled: boolean },
) {
	const secrets: Record<string, string> = {
		CLOUDFLARE_PRODUCTION_DEPLOY_TOKEN: TOKEN,
	};
	const value = (name: string): unknown => {
		const [scope = "", key = "", kind, output = ""] = name.split(".");
		if (scope === "secrets") return secrets[key] ?? "";
		if (name === "github.repository") return "jessewalberg/civic-observatory";
		if (name === "github.sha") return HEAD;
		if (scope === "steps" && kind === "outcome") return outcomes[key] ?? "";
		if (scope === "steps" && kind === "outputs")
			return stepOutputs[key]?.[output] ?? "";
		throw new Error(`The rehearsal does not know ${name}.`);
	};
	const evaluate = (expression: string): unknown => {
		const translated = expression.replace(
			/'[^']*'|(?:failure|cancelled|success)\(\)|[a-z]+(?:\.\w+)+/gi,
			(token) =>
				token.startsWith("'")
					? JSON.stringify(token.slice(1, -1))
					: token.endsWith("()")
						? `is.${token.slice(0, -2)}`
						: `value(${JSON.stringify(token)})`,
		);
		if (!/^(?:[\s()&|=!]|"[^"]*"|is\.\w+|value\("[^"]*"\))*$/.test(translated))
			throw new Error(`The rehearsal cannot read: ${expression}`);
		const { failed, cancelled } = getFlags();
		const is = {
			failure: failed && !cancelled,
			cancelled,
			success: !failed && !cancelled,
		};
		return new Function("is", "value", `return (${translated});`)(is, value);
	};
	const expand = (written: string) =>
		written.replace(/\$\{\{\s*(.+?)\s*\}\}/g, (_, expression: string) =>
			String(evaluate(expression)),
		);
	const runsNow = (condition: string | undefined) => {
		const { failed, cancelled } = getFlags();
		if (!condition) return !failed && !cancelled;
		const explicit = /\b(?:failure|cancelled|success|always)\(\)/.test(
			condition,
		);
		return (
			(explicit || (!failed && !cancelled)) && Boolean(evaluate(condition))
		);
	};
	return { expand, runsNow };
}

function setupRehearsalDir() {
	const directory = join(root, ".smoke", `release-${randomUUID()}`);
	const outside = mkdtempSync(join(tmpdir(), "civic-rehearsal-"));
	mkdirSync(join(directory, "bin"), { recursive: true });
	mkdirSync(join(directory, "temp"));
	mkdirSync(join(directory, "node_modules/alchemy/bin"), { recursive: true });
	writeFileSync(join(directory, "node_modules/alchemy/bin/cli.js"), CLI);
	for (const part of ["scripts", "src/lib", "public"])
		cpSync(join(root, part), join(directory, part), { recursive: true });
	writeFileSync(join(directory, "package.json"), '{"type":"module"}');
	for (const name of ["bun", "bunx"])
		writeFileSync(
			join(directory, "bin", name),
			`#!/bin/bash\nexec "${process.execPath}" scripts/rehearsal-bun.ts ${name} "$@"\n`,
			{ mode: 0o755 },
		);
	writeFileSync(
		join(directory, "bin/git"),
		`#!/bin/bash\ncase "$1" in rev-parse) echo ${HEAD};; status) ;; *) exit 1;; esac\n`,
		{ mode: 0o755 },
	);
	return { directory, outside, outputs: join(directory, "outputs") };
}

function makeLogCollector(state: State) {
	const shown: string[] = [];
	const raw: string[] = [];
	const masks = [TOKEN];
	const publish = (line: string) =>
		shown.push(
			masks.reduce((safe_, hidden) => safe_.replaceAll(hidden, "***"), line),
		);
	const take = (output: string) => {
		for (const line of output.split("\n")) {
			const masked = /^::add-mask::(.+)$/.exec(line)?.[1];
			if (masked && PRIVATE.includes(masked)) {
				masks.push(masked);
				continue;
			}
			if (line.trimStart().startsWith("::"))
				state.wrong.push(`a command to the runner: ${line}`);
			raw.push(line);
			publish(line);
		}
	};
	return { shown, raw, publish, take };
}

interface StepRunCtx {
	job: Job;
	scenario: Scenario;
	state: State;
	directory: string;
	outside: string;
	outputs: string;
	origins: {
		cloudflare: string;
		live: string;
		plain: string;
		alchemy: string;
	};
	expand: (written: string) => string;
	publish: (line: string) => void;
	take: (output: string) => void;
	outcomes: Record<string, string>;
	stepOutputs: Record<string, Record<string, string>>;
}

async function runRehearsalStep(ctx: StepRunCtx, step: Step, runCmd: string) {
	const { scenario, state, directory, outside, outputs, origins } = ctx;
	const name = step.name ?? runCmd;
	writeFileSync(outputs, "");
	const env = Object.fromEntries(
		Object.entries({ ...ctx.job.env, ...step.env }).map(([key, written]) => [
			key,
			ctx.expand(String(written)),
		]),
	);
	ctx.publish(`Run ${runCmd}`);
	for (const [key, held] of Object.entries(env))
		ctx.publish(`  ${key}: ${held}`);
	const child = start(
		"bash",
		["--noprofile", "--norc", "-e", "-o", "pipefail", "-c", runCmd],
		{
			PATH: `${join(directory, "bin")}:${join(process.execPath, "..")}:/usr/bin:/bin`,
			HOME: directory,
			RUNNER_TEMP: join(directory, "temp"),
			TMPDIR: outside,
			GITHUB_ACTIONS: "true",
			RUNNER_ENVIRONMENT: "github-hosted",
			GITHUB_EVENT_NAME: "push",
			GITHUB_REF: "refs/heads/main",
			GITHUB_REPOSITORY: "jessewalberg/civic-observatory",
			GITHUB_RUN_ID: "1001",
			GITHUB_RUN_ATTEMPT: "1",
			GITHUB_WORKFLOW_REF:
				"jessewalberg/civic-observatory/.github/workflows/production.yml@refs/heads/main",
			GITHUB_OUTPUT: outputs,
			CLOUDFLARE_API: origins.cloudflare,
			SITE_ORIGIN: origins.live,
			PLAIN_ORIGIN: origins.plain,
			REHEARSAL_ALCHEMY: origins.alchemy,
			...env,
		},
		directory,
	);
	state.killStep = child.kill;
	const { code, output } = await child.done;
	state.killStep = undefined;
	const outcome = state.interrupted
		? "cancelled"
		: code === 0
			? "success"
			: "failure";
	ctx.take(output.trim());
	ctx.publish(`[${outcome}] ${name}`);
	if (step.id) {
		ctx.outcomes[step.id] = outcome;
		ctx.stepOutputs[step.id] = Object.fromEntries(
			readFileSync(outputs, "utf8")
				.split("\n")
				.filter(Boolean)
				.map((line) => [
					line.slice(0, line.indexOf("=")),
					line.slice(line.indexOf("=") + 1),
				]),
		);
	}
	const cancelledHere =
		state.interrupted ||
		Boolean(scenario.cancelAfter && name.includes(scenario.cancelAfter));
	state.interrupted = false;
	return { failedHere: outcome === "failure", cancelledHere };
}

function createInitialState(scenario: Scenario): State {
	return {
		block: scenario.block !== "gone",
		events: [],
		wrong: [],
		interrupted: false,
	};
}

function finishRehearsal(
	scenario: Scenario,
	state: State,
	items: number,
	failed: boolean,
	cancelled: boolean,
	outside: string,
	directory: string,
	shown: string[],
	raw: string[],
) {
	const ended = {
		job: cancelled ? "cancelled" : failed ? "failure" : "success",
		block: state.block ? "on" : "gone",
		events: state.events,
	};
	if (readdirSync(outside).length > 0)
		state.wrong.push("a run kept somebody else's words in a file");
	rmSync(outside, { recursive: true, force: true });
	rmSync(directory, { recursive: true, force: true });
	const log = shown.join("\n");
	const written = raw.join("\n");
	const leaks = PRIVATE.filter(
		(held) => log.includes(held) || written.includes(held),
	);
	const strange = strangeWords(`${log}\n${written}`);
	check(
		JSON.stringify(ended) === JSON.stringify(scenario.ends) &&
			state.wrong.length === 0 &&
			[scenario.says ?? []].flat().every((said) => log.includes(said)) &&
			leaks.length === 0 &&
			strange.length === 0,
		`${scenario.name}: ${ended.job}; the block is ${ended.block}; ${ended.events.join(", ") || "nothing happened"}; nothing private printed`,
		`${JSON.stringify({ ended, expected: scenario.ends, wrong: state.wrong, says: scenario.says, leaks, strange, items }, null, 1)}\n${log}`,
	);
}

export async function rehearse(
	worker: BuiltWorker,
	items: number,
	job: Job,
	scenario: Scenario,
) {
	const { directory, outside, outputs } = setupRehearsalDir();
	const state = createInitialState(scenario);
	const cloudflare = await startCloudflare(scenario, state);
	const { live, plain, alchemy } = await startOrigins(worker, scenario, state);
	const stepOutputs: Record<string, Record<string, string>> = {};
	const outcomes: Record<string, string> = {};
	let failed = false;
	let cancelled = false;
	const { expand, runsNow } = makeEvaluator(stepOutputs, outcomes, () => ({
		failed,
		cancelled,
	}));
	const { shown, raw, publish, take } = makeLogCollector(state);
	const stepCtx: StepRunCtx = {
		job,
		scenario,
		state,
		directory,
		outside,
		outputs,
		origins: { cloudflare, live, plain, alchemy },
		expand,
		publish,
		take,
		outcomes,
		stepOutputs,
	};
	for (const step of job.steps) {
		if (!step.run) continue;
		if (!runsNow(step.if)) {
			if (step.id) outcomes[step.id] = "skipped";
			continue;
		}
		const res = await runRehearsalStep(stepCtx, step, step.run);
		if (res.failedHere) failed = true;
		if (res.cancelledHere) cancelled = true;
	}
	finishRehearsal(
		scenario,
		state,
		items,
		failed,
		cancelled,
		outside,
		directory,
		shown,
		raw,
	);
}
