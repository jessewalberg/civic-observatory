// `unshare -rn bun run check:guard`: what each stage declares, and the guard's refusal
// matrix (docs/runbooks/release.md; no unit tests, Jesse 2026-10-09). Runs the real
// guard, Alchemy's real CLI on the real stack file, and the domain, wait and operator's
// scripts, each in a clean environment with an invented account and token, and reads
// what they say. It refuses to run with a network, so nothing can reach Cloudflare: an
// allowed case is one that gets as far as Alchemy's state store and finds nobody there.
// Needs a clean checkout (an apply does too).
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildGuardCases, type Env, type GuardCase } from "./check-guard-cases";
import { type Declared, stageFacts } from "./check-guard-stages";

const root = fileURLToPath(new URL("..", import.meta.url));
const git = (...args: string[]) => {
	const result = spawnSync("git", args, { cwd: root, encoding: "utf8" });
	if (result.status !== 0) throw new Error(`git ${args[0]} failed`);
	return result.stdout.trim();
};
const HEAD = git("rev-parse", "HEAD");
/** A real commit that is not HEAD. */
const OTHER = git("rev-parse", "HEAD~1");
const home = mkdtempSync(join(tmpdir(), "civic-guard-"));
/** Untracked, so it makes the tree dirty without changing a file. */
const probe = `${root}guard-probe.txt`;

const base: Env = {
	PATH: process.env.PATH ?? "/usr/bin:/bin",
	HOME: home,
	ALCHEMY_TELEMETRY_DISABLED: "1",
	DO_NOT_TRACK: "1",
	CLOUDFLARE_ACCOUNT_ID: "0".repeat(32),
	CLOUDFLARE_API_TOKEN: "synthetic-not-a-token",
	APP_RELEASE: HEAD,
};
const preview: Env = {
	...base,
	ALCHEMY_STAGE: "preview",
	ALCHEMY_PROFILE: "civic-docket-preview",
};
const production: Env = {
	...base,
	ALCHEMY_STAGE: "production",
	ALCHEMY_PROFILE: "civic-docket-production-ci",
};
const WORKFLOWS = "jessewalberg/civic-observatory/.github/workflows";
/** Everything production.yml's job has. */
const job: Env = {
	...production,
	GITHUB_ACTIONS: "true",
	RUNNER_ENVIRONMENT: "github-hosted",
	GITHUB_EVENT_NAME: "push",
	GITHUB_REF: "refs/heads/main",
	GITHUB_WORKFLOW_REF: `${WORKFLOWS}/production.yml@refs/heads/main`,
	CIVIC_PRODUCTION_RELEASE: "production.yml",
};

function run(args: string[], env: Env, until?: string) {
	return new Promise<{ code: number | null; output: string }>((resolve) => {
		const child = spawn(process.execPath, args, {
			cwd: root,
			// Only what the case names: none of this process's own environment.
			env: { ...env },
			detached: true,
			stdio: ["ignore", "pipe", "pipe"],
		});
		// Its whole group: Alchemy's CLI runs the stack file in a second process.
		const kill = () => {
			try {
				if (child.pid) process.kill(-child.pid, "SIGKILL");
			} catch {
				// Already gone.
			}
		};
		const stop = setTimeout(kill, 180_000);
		let output = "";
		for (const stream of [child.stdout, child.stderr])
			stream.on("data", (chunk) => {
				// Time enough to show what it would do after saying so.
				if (
					until &&
					!output.includes(until) &&
					`${output}${chunk}`.includes(until)
				)
					setTimeout(kill, 5_000);
				output += chunk;
			});
		child.on("close", (code) => {
			clearTimeout(stop);
			resolve({ code, output });
		});
	});
}

/** Only the cases whose name holds this, for a break; a whole run names none. */
const CASE = process.env.STACK_GUARD_CASE ?? "";
let cases = 0;

async function check({ name, args, env, says, waits, allowed }: GuardCase) {
	if (!name.includes(CASE)) return;
	const { code, output } = await run(args, env, waits && says);
	const reached = output.includes("Loading stack state");
	// In a run Alchemy's own words are not shown: how it ended is.
	const unanswered = env.GITHUB_ACTIONS
		? /^Alchemy: \d+ lines are not shown here; it ended with 1\.$/m.test(
				output,
			) && !/Transport error/.test(output)
		: /Transport error/.test(output);
	const good = allowed
		? reached && unanswered
		: code !== 0 && !reached && output.includes(says ?? "");
	if (!good)
		throw new Error(`check:guard failed: ${name} (exit ${code})\n${output}`);
	cases += 1;
	console.log(
		allowed
			? `ok - allowed, as far as the state store: ${name}`
			: `ok - refused: ${name}: ${says}`,
	);
}

/** The stack file evaluated for one stage (scripts/declared-stage.ts). */
async function declared(env: Env): Promise<Declared> {
	const { output } = await run(["scripts/declared-stage.ts", "plan"], env);
	const line = output.split("\n").find((text) => text.startsWith("{"));
	if (!line) throw new Error(`check:guard failed: no stage\n${output}`);
	return JSON.parse(line) as Declared;
}

/** What each stage declares (README.md, "Stages and release"). */
async function checkStages() {
	const [live, first, preview_] = await Promise.all([
		declared(production),
		declared({ ...production, PRODUCTION_DOMAIN: "unmanaged" }),
		declared(preview),
	]);
	for (const [name, good] of stageFacts(root, HEAD, live, first, preview_)) {
		if (!name.includes(CASE)) continue;
		if (!good)
			throw new Error(
				`check:guard failed: ${name}\n${JSON.stringify({ live, first, preview: preview_ }, null, 1)}`,
			);
		cases += 1;
		console.log(`ok - declared: ${name}`);
	}
}

const { refused: REFUSED, dirty: DIRTY, allowed: ALLOWED } = buildGuardCases({
	base,
	preview,
	production,
	job,
	head: HEAD,
	other: OTHER,
});

try {
	const online = await fetch("https://api.cloudflare.com/", {
		signal: AbortSignal.timeout(5_000),
	}).catch(() => undefined);
	if (online)
		throw new Error(
			"Refused: this machine is online. Use `unshare -rn bun run check:guard`.",
		);
	if (git("status", "--porcelain") !== "")
		throw new Error("check:guard needs a clean checkout.");
	console.log(`HEAD ${HEAD}; no network`);
	await checkStages();
	// Eight at a time: most are one short process each.
	for (let at = 0; at < REFUSED.length; at += 8) {
		const results = await Promise.allSettled(
			REFUSED.slice(at, at + 8).map(check),
		);
		for (const result of results)
			if (result.status === "rejected") throw result.reason;
	}
	if (DIRTY.some(({ name }) => name.includes(CASE))) {
		writeFileSync(probe, "the guard must refuse a dirty tree\n");
		for (const one of DIRTY) await check(one);
		rmSync(probe, { force: true });
	}
	const results = await Promise.allSettled(ALLOWED.map(check));
	for (const result of results)
		if (result.status === "rejected") throw result.reason;
	if (git("status", "--porcelain") !== "")
		throw new Error("check:guard failed: it left the tree changed.");
	if (cases === 0) throw new Error(`check:guard has no case named "${CASE}".`);
	console.log(`check:guard passed (${cases} cases)`);
} catch (error) {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
} finally {
	rmSync(probe, { force: true });
	rmSync(home, { recursive: true, force: true });
}
