// `bun run check:release`: the production release, rehearsed (docs/runbooks/release.md;
// no unit tests, Jesse 2026-10-09). Local only; no cloud or GitHub call.
import { randomBytes } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type BuiltWorker, startBuiltWorker } from "./built-worker";
import {
	check,
	closers,
	freePort,
	getCases,
	HEAD,
	LEAST,
	publicLog,
	root,
	runCases,
	running,
	workflows,
} from "./check-release-harness";
import {
	dataCases,
	OTHER_DATA,
	previewCases,
	productionCases,
} from "./check-release-production";
import { type Job, rehearse, type Workflow } from "./check-release-rehearse";
import { SCENARIOS_A } from "./check-release-scenarios-a";
import { SCENARIOS_B } from "./check-release-scenarios-b";
import { SCENARIOS_C } from "./check-release-scenarios-c";
import { startTiming } from "./check-release-timing";
import { GIVE_BACK_STEP, MOVE_STEP } from "./cloudflare-api";
import { enlarged, loadInto, readBundleFile } from "./harness";

declare const Bun: { YAML: { parse(text: string): unknown } };

const readWorkflow = (name: string) =>
	Bun.YAML.parse(readFileSync(join(workflows, name), "utf8")) as Workflow;
const same = (one: unknown, other: unknown) =>
	JSON.stringify(one) === JSON.stringify(other);

const DEPLOY =
	/\b(?:wrangler\s+(?:pages\s+)?deploy|(?:bun|npm|pnpm|yarn)(?:\s+run)?\s+deploy\b|(?:bash|sh)\s+\S*deploy\S*|\.\/\S*deploy\S*)/i;
const PUTS =
	/wrangler(?:\.js)?["']?,?\s+["']?(?:pages|deploy|versions|secret|triggers|publish|delete|d1["',\s]+(?:execute|migrations)[^\n]*--remote)|--remote\b|alchemy\/bin\/cli|bunx?\s+alchemy|npx\s+alchemy/;

const MOVES = "steps.inspect.outputs.move == 'true'";
const CUTOVER = "steps.inspect.outputs.cutover == 'true'";
const SECRET = "${{ secrets.CLOUDFLARE_PRODUCTION_DEPLOY_TOKEN }}";

function checkReadOnlyWorkflow(name: string) {
	const workflow = readWorkflow(name);
	const jobs = Object.values(workflow.jobs);
	const readOnly = (permissions: unknown) =>
		typeof permissions === "object" &&
		permissions !== null &&
		!Array.isArray(permissions) &&
		Object.values(permissions).every(
			(scope) => scope === "read" || scope === "none",
		);
	check(
		readOnly(workflow.permissions) &&
			jobs.length > 0 &&
			jobs.every(
				(job) => job.permissions === undefined || readOnly(job.permissions),
			),
		`${name}: read-only permissions for the workflow and every job`,
	);
	check(
		jobs.every(
			(job) =>
				Array.isArray(job.steps) &&
				job.steps.length > 0 &&
				job.steps.every(
					(step) => !/deploy|alchemy|wrangler/i.test(JSON.stringify(step)),
				),
		),
		`${name}: no deploy, Alchemy or Wrangler step`,
	);
}

function checkProductionHeader(source: string, workflow: Workflow, job: Job) {
	check(
		same(job.steps[0], {
			name: "Only in jessewalberg/civic-observatory",
			if: "github.repository != 'jessewalberg/civic-observatory'",
			run: "exit 1",
		}),
		"production.yml: a fork's run stops at its first step, before any secret or deploy",
	);
	check(
		same(workflow.on, {
			push: {
				branches: ["main"],
				paths: ["stack/**", ".github/workflows/production.yml"],
			},
		}) &&
			job.if ===
				"github.event_name == 'push' && github.ref == 'refs/heads/main'",
		"production.yml starts on a push to this repository's main that changes the docket, and on nothing else",
	);
	check(
		job["runs-on"] === "ubuntu-24.04" &&
			typeof job.environment === "object" &&
			job.environment.name === "production" &&
			same(job.concurrency, {
				group: "civic-docket-production",
				"cancel-in-progress": false,
			}) &&
			same(job.defaults, { run: { "working-directory": "stack" } }),
		"production.yml: a GitHub-hosted runner, the production environment, one run at a time, none cancelled, in stack/",
	);
	check(
		same(workflow.permissions, {}) &&
			same(job.permissions, { contents: "read", actions: "read" }),
		"production.yml: no permission but the job's two reads",
	);
	const uses = job.steps.filter(({ uses }) => uses);
	check(
		uses.every(({ uses }) => /^[\w-]+\/[\w-]+@[0-9a-f]{40}$/.test(uses ?? "")) &&
			same(
				uses.map(({ uses }) => uses?.split("@")[0]),
				["actions/checkout", "actions/setup-node", "oven-sh/setup-bun"],
			) &&
			uses[0]?.with?.["persist-credentials"] === false &&
			uses[1]?.with?.["package-manager-cache"] === false &&
			uses[2]?.with?.["no-cache"] === true &&
			!/actions\/cache|upload-artifact|download-artifact/.test(source),
		"production.yml: three actions, each pinned by commit; no credential kept, no cache, no artifact",
	);
}

function checkProductionSteps(
	source: string,
	job: Job,
	scripts: Record<string, string>,
) {
	const runs = job.steps.map((step) => step.run ?? "");
	const credentialed = job.steps.findIndex((step) =>
		JSON.stringify(step).includes("secrets."),
	);
	check(
		same(
			runs.slice(0, credentialed).filter((run) => run !== ""),
			[
				"exit 1",
				"bun install --frozen-lockfile",
				"bun audit --prod --audit-level=high",
				"bun run check",
				"bun run build",
				"bunx playwright install --with-deps chromium-headless-shell",
				"bun run check:docket",
				"bun run check:signup",
				"bun run check:pages",
				"bun run check:limits",
				"rm -rf dist",
			],
		) && !JSON.stringify(job.env).includes("secrets."),
		"production.yml: install, audit, lint, build, types and the checks come before any step with a secret",
	);
	const [inspect, ...after] = job.steps.slice(credentialed);
	check(
		inspect?.run === "bun scripts/production-domain.ts inspect" &&
			same(
				after.map(({ run, if: when }) => [run, when ?? ""]),
				[
					["bun scripts/check-production.ts https://civicobservatory.com reachable", MOVES],
					["bun run deploy:production:ci", MOVES],
					["bun scripts/await-docket.ts", MOVES],
					["bun scripts/check-production.ts workers.dev cutover", MOVES],
					["bun scripts/production-domain.ts move", MOVES],
					["bun run deploy:production:ci", ""],
					['bun scripts/check-production.ts https://civicobservatory.com "$CHECK_MODE"', ""],
					["bun scripts/production-domain.ts restore", `(failure() || cancelled()) && ${CUTOVER}`],
				],
			),
		"production.yml: inspect, then the cutover in its order, only the apply and the check on every push, and the give-back until a run has finished the cutover",
		JSON.stringify(after.map(({ run, if: when }) => [run, when ?? ""]), null, 1),
	);
	const named = (name: string) => job.steps.filter((step) => step.name === name);
	const [move, back] = [named(MOVE_STEP), named(GIVE_BACK_STEP)];
	check(
		move.length === 1 &&
			move[0]?.id === "move" &&
			move[0].run === "bun scripts/production-domain.ts move" &&
			back.length === 1 &&
			back[0]?.run === "bun scripts/production-domain.ts restore" &&
			same(back[0].env, {
				CLOUDFLARE_API_TOKEN: SECRET,
				MOVE_OUTCOME: "${{ steps.move.outcome }}",
				MOVE_ASKED: "${{ steps.move.outputs.asked }}",
				MOVE_UNANSWERED: "${{ steps.move.outputs.unanswered }}",
				CARRIES_ON: "${{ steps.inspect.outputs.carries_on }}",
			}),
		"production.yml: the move and the give-back have the names later runs look for, and the give-back is told what this run moved or carries on",
		JSON.stringify([move, back], null, 1),
	);
	const deploys = job.steps.filter((step) => DEPLOY.test(step.run ?? ""));
	check(
		deploys.length === 2 &&
			deploys.every((step) => step.run === "bun run deploy:production:ci") &&
			scripts["deploy:production:ci"] === "bun scripts/infra.ts deploy --yes" &&
			deploys[0]?.env?.PRODUCTION_DOMAIN === "unmanaged" &&
			deploys[1]?.env?.PRODUCTION_DOMAIN === undefined &&
			deploys[1]?.if === undefined,
		"a card's reader of the workflow sees the two applies, the second unconditional, and nothing else",
	);
	checkProductionSecrets(source, job, runs);
}

function checkProductionSecrets(source: string, job: Job, runs: string[]) {
	const knows = job.steps
		.filter((step) => JSON.stringify(step.env ?? {}).includes("secrets."))
		.map((step) => step.run);
	check(
		same(knows, [
			"bun scripts/production-domain.ts inspect",
			"bun run deploy:production:ci",
			"bun scripts/production-domain.ts move",
			"bun run deploy:production:ci",
			"bun scripts/production-domain.ts restore",
		]) &&
			(source.match(/secrets\.\w+/g) ?? []).every(
				(secret) => secret === "secrets.CLOUDFLARE_PRODUCTION_DEPLOY_TOKEN",
			) &&
			same(
				job.steps
					.filter((step) =>
						JSON.stringify(step.env ?? {}).includes("github.token"),
					)
					.map(({ id }) => id),
				["inspect"],
			),
		"production.yml: one secret, the deploy token, which reaches only the steps that call Cloudflare; GitHub's read token reaches the inspection alone",
	);
	check(
		!runs.some((run) => run.includes("${{")),
		"production.yml: no expression is pasted into a command",
	);
}

function checkOtherWorkflowsAndTree(
	source: string,
	scripts: Record<string, string>,
) {
	const readOnly = ["final-boss-check.yml", "preview-backstop.yml"];
	const others = readdirSync(workflows)
		.filter((name) => name !== "production.yml")
		.sort();
	check(
		same(others, ["deploy.yml", ...readOnly]),
		"only the expected verification workflows accompany production.yml",
	);
	for (const name of readOnly) checkReadOnlyWorkflow(name);
	const other = readFileSync(join(workflows, "deploy.yml"), "utf8");
	const checking = readWorkflow("deploy.yml");
	check(
		same(Object.keys(checking.on), ["push", "pull_request"]) &&
			same(checking.on.push, { branches: ["main"] }) &&
			same(Object.keys(checking.jobs), ["verify", "stack"]) &&
			same(checking.permissions, { contents: "read" }) &&
			!/environment:|secrets\.|actions\/cache|upload-artifact/.test(other) &&
			Object.values(checking.jobs).every(
				(entry) =>
					/^ubuntu-/.test(String(entry["runs-on"])) &&
					entry.permissions === undefined &&
					!entry.steps.some((step) => DEPLOY.test(step.run ?? "")),
			),
		"deploy.yml: its two jobs, on pull requests and main, with no environment, secret, wider permission, artifact or deploy",
	);
	check(
		!/pull_request_target|workflow_run|workflow_dispatch|issue_comment|self-hosted|repository_dispatch/.test(
			`${source.replace(/#.*$/gm, "")}${other.replace(/#.*$/gm, "")}`,
		) &&
			Object.values(checking.jobs).every((entry) =>
				entry.steps
					.filter(({ uses }) => uses)
					.every(
						({ uses, with: given }) =>
							/@[0-9a-f]{40}$/.test(uses ?? "") &&
							(!uses?.startsWith("actions/checkout") ||
								given?.["persist-credentials"] === false),
					),
			),
		"no workflow starts for a stranger's event or on a machine of ours; every action is pinned by commit, and no checkout keeps a credential",
	);
	const files = (folder: string): string[] =>
		readdirSync(folder, { withFileTypes: true, recursive: true })
			.filter((entry) => entry.isFile())
			.map((entry) => join(entry.parentPath, entry.name));
	const own = [
		...files(join(root, "scripts")),
		join(root, "alchemy.run.ts"),
		join(root, "package.json"),
	];
	const release = own.filter(
		(name) => !/\/(?:check|rehearsal)-[\w-]+\.tsx?$/.test(name),
	);
	check(
		release
			.filter((name) => PUTS.test(readFileSync(name, "utf8")))
			.map((name) => name.slice(root.length))
			.join() === "scripts/infra.ts" &&
			Object.values(scripts).every((script) => !PUTS.test(script)),
		"nothing in this folder can put anything on Cloudflare but the guard",
		release.filter((name) => PUTS.test(readFileSync(name, "utf8"))).join(),
	);
	check(
		[...release, join(workflows, "production.yml")].every(
			(name) =>
				!/rulesets|firewall\/|\/dns_records|\/settings\/rum|WAF_TOKEN/.test(
					readFileSync(name, "utf8"),
				),
		),
		"no script or step of the release has a call that reads or writes a firewall rule, a DNS record or a zone setting",
	);
}

function workflowFacts(): Job {
	const source = readFileSync(join(workflows, "production.yml"), "utf8");
	const workflow = readWorkflow("production.yml");
	const job = workflow.jobs.production;
	if (!job || Object.keys(workflow.jobs).length !== 1)
		throw new Error("check:release failed: production.yml has one job");
	const scripts = (
		JSON.parse(readFileSync(`${root}package.json`, "utf8")) as {
			scripts: Record<string, string>;
		}
	).scripts;
	checkProductionHeader(source, workflow, job);
	checkProductionSteps(source, job, scripts);
	checkOtherWorkflowsAndTree(source, scripts);
	return job;
}

const SCENARIOS = [...SCENARIOS_A, ...SCENARIOS_B, ...SCENARIOS_C];
const CASE = process.env.STACK_RELEASE_CASE ?? "";
const chosen = ({ name }: { name: string }) =>
	CASE.split("|").some((part) => name.includes(part));

async function main() {
	const workers: BuiltWorker[] = [];
	const bundle = enlarged(readBundleFile(), LEAST);
	const stages: Record<string, BuiltWorker> = {};
	const startStage = async (
		name: string,
		env: "production" | "preview",
		data = bundle,
	) => {
		const worker = await startBuiltWorker(
			await freePort(),
			{
				bindings: {
					APP_ENV: env,
					SIGNUP_CLIENT_KEY: randomBytes(32).toString("hex"),
				},
				limit: "bound",
				https: env === "production",
			},
			HEAD,
		);
		workers.push(worker);
		stages[name] = worker;
		await loadInto(worker, data);
	};
	const stage = (name: string) => () => {
		const worker = stages[name];
		if (!worker) throw new Error(`${name} is not started`);
		return worker;
	};
	try {
		const job = workflowFacts();
		const production = (
			await productionCases(stage("production"), bundle.items.length)
		).filter(chosen);
		const preview = previewCases(stage("preview")).filter(chosen);
		const others = OTHER_DATA.flatMap(({ name, data, red }) =>
			dataCases(stage(name), name, data(), red),
		).filter(chosen);
		const scenarios = SCENARIOS.filter(chosen);
		if (
			CASE &&
			CASE !== "facts" &&
			!production.length &&
			!preview.length &&
			!others.length &&
			!scenarios.length
		)
			throw new Error(`check:release has no case named "${CASE}".`);
		await publicLog();
		await startTiming();
		if (production.length || scenarios.length)
			await startStage("production", "production");
		await runCases(production);
		if (preview.length) await startStage("preview", "preview");
		await runCases(preview);
		for (const { name, data } of OTHER_DATA)
			if (others.some((one) => one.name.includes(name)))
				await startStage(name, "production", data());
		await runCases(others);
		const next = scenarios.values();
		await Promise.all(
			Array.from({ length: 4 }, async () => {
				for (const scenario of next)
					await rehearse(stage("production")(), bundle.items.length, job, scenario);
			}),
		);
		check(
			workers.every(({ egress }) => egress.length === 0),
			"no Worker sent a request anywhere during all of the above",
		);
		console.log(`check:release passed (${getCases()} cases)`);
	} catch (error) {
		console.error(error instanceof Error ? error.message : error);
		process.exitCode = 1;
	} finally {
		for (const child of running) child.kill("SIGKILL");
		for (const close of closers) close();
		for (const worker of workers) await worker.stop();
	}
	for (const child of running) child.kill("SIGKILL");
	process.exit();
}

await main();
