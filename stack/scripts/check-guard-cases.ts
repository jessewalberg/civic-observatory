export type Env = Record<string, string>;

export interface GuardCase {
	name: string;
	args: string[];
	env: Env;
	says?: string;
	waits?: true;
	allowed?: true;
}

export interface GuardEnvs {
	base: Env;
	preview: Env;
	production: Env;
	job: Env;
	head: string;
	other: string;
}

const WORKFLOWS = "jessewalberg/civic-observatory/.github/workflows";
const COMMIT = "Deploy refused: APP_RELEASE must be HEAD, the full SHA.";
const ONLY =
	"Only plan and deploy are allowed for the preview and production stages.";
const USE_DOMAIN = "Use: bun scripts/production-domain.ts inspect|move|restore";
const APPROVED = [
	"--stage",
	"production",
	"--production-approved",
	"a".repeat(40),
];

export const without = (env: Env, ...names: string[]): Env =>
	Object.fromEntries(
		Object.entries(env).filter(([name]) => !names.includes(name)),
	);

export const guardArgs = (...args: string[]) => ["scripts/infra.ts", ...args];
export const domainArgs = (...args: string[]) => [
	"scripts/production-domain.ts",
	...args,
];
export const directArgs = (stage: string, ...args: string[]) => [
	"node_modules/alchemy/bin/cli.js",
	...args,
	"--stage",
	stage,
	"--profile",
	"civic-guard",
	"--config",
	"alchemy.run.ts",
];
export const alchemyArgs = (...args: string[]) => [
	"node_modules/alchemy/bin/cli.js",
	...args,
	"--config",
	"alchemy.run.ts",
];

const refusedIn = (what: string, why: string) =>
	`${what} only in production.yml's job after a push to main (${why}).`;

function buildNotTheJob(job: Env): [string, Env, string][] {
	return [
		["no CI at all", without(job, "GITHUB_ACTIONS"), "not GitHub Actions"],
		[
			"a self-hosted runner",
			{ ...job, RUNNER_ENVIRONMENT: "self-hosted" },
			"not a GitHub-hosted runner",
		],
		...[
			"pull_request",
			"pull_request_target",
			"workflow_dispatch",
			"schedule",
		].map((event): [string, Env, string] => [
			`a ${event} event`,
			{ ...job, GITHUB_EVENT_NAME: event },
			"not a push",
		]),
		...["refs/heads/t3/civic-stages", "refs/pull/1/merge", "refs/tags/v1"].map(
			(ref): [string, Env, string] => [
				ref,
				{ ...job, GITHUB_REF: ref },
				"not refs/heads/main",
			],
		),
		...[
			`${WORKFLOWS}/deploy.yml@refs/heads/main`,
			`${WORKFLOWS}/production.yml@refs/heads/other`,
			"somebody/civic-observatory/.github/workflows/production.yml@refs/heads/main",
		].map((workflow): [string, Env, string] => [
			`workflow ${workflow}`,
			{ ...job, GITHUB_WORKFLOW_REF: workflow },
			"not the production workflow",
		]),
		[
			"the job's marker missing",
			without(job, "CIVIC_PRODUCTION_RELEASE"),
			"the production job's marker is missing",
		],
		...[
			"CLAUDECODE",
			"CLAUDE_CODE_CHILD_SESSION",
			"CODEX_HOME",
			"T3CODE_SESSION",
		].map((name): [string, Env, string] => [
			`an agent session (${name})`,
			{ ...job, [name]: "1" },
			"a coding-agent session",
		]),
	];
}

function buildGuardDeployRefusals(
	envs: GuardEnvs,
	notTheJob: [string, Env, string][],
): GuardCase[] {
	const { job, head, other } = envs;
	return [
		...notTheJob.map(([name, env, why]) => ({
			name: `guard, production, ${name}`,
			args: guardArgs("deploy", "--yes"),
			env,
			says: refusedIn("Production deploys run", why),
		})),
		{
			name: "guard, the job, without --yes",
			args: guardArgs("deploy"),
			env: job,
			says: "The production job deploys with --yes.",
		},
		{
			name: "guard, the job, PRODUCTION_DOMAIN=cutover",
			args: guardArgs("deploy", "--yes"),
			env: { ...job, PRODUCTION_DOMAIN: "cutover" },
			says: "Set PRODUCTION_DOMAIN to managed or unmanaged.",
		},
		{
			name: "guard, the job, APP_RELEASE another commit",
			args: guardArgs("deploy", "--yes"),
			env: { ...job, APP_RELEASE: other },
			says: COMMIT,
		},
		{
			name: "guard, the job, APP_RELEASE a short SHA",
			args: guardArgs("deploy", "--yes"),
			env: { ...job, APP_RELEASE: head.slice(0, 12) },
			says: COMMIT,
		},
	];
}

function buildDirectDeployRefusals(
	envs: GuardEnvs,
	notTheJob: [string, Env, string][],
): GuardCase[] {
	const { preview, production, job, other } = envs;
	return [
		...notTheJob.map(([name, env, why]) => ({
			name: `direct, production, ${name}`,
			args: directArgs("production", "deploy", "--yes"),
			env,
			says: refusedIn("Production deploys run", why),
		})),
		{
			name: "direct, production deploy --dry-run, not the job",
			args: directArgs("production", "deploy", "--dry-run"),
			env: production,
			says: "Production deploys run only in",
		},
		...(
			[
				["preview", preview],
				["production", production],
				["the job itself", job],
			] as const
		).flatMap(([name, env]): GuardCase[] => {
			const stage = env.ALCHEMY_STAGE ?? "";
			return [
				{
					name: `direct, ${name}, unsafe nuke`,
					args: alchemyArgs("unsafe", "nuke", "--dry-run", "--yes"),
					env,
					says: ONLY,
				},
				{
					name: `direct, ${name}, unsafe nuke, a global option before it`,
					args: alchemyArgs(
						"--no-input",
						"unsafe",
						"nuke",
						"--dry-run",
						"--yes",
					),
					env,
					says: ONLY,
				},
				{
					name: `direct, ${name}, state list`,
					args: alchemyArgs("state", "list"),
					env,
					says: ONLY,
				},
				{
					name: `direct, ${name}, drift`,
					args: directArgs(stage, "drift"),
					env,
					says: ONLY,
				},
				{
					name: `direct, ${name}, destroy`,
					args: directArgs(stage, "destroy", "--yes"),
					env,
					says: ONLY,
				},
				{
					name: `direct, ${name}, dev`,
					args: directArgs(stage, "dev"),
					env,
					says: ONLY,
					waits: true,
				},
				{
					name: `direct, ${name}, deploy, a global option before it`,
					args: [
						...directArgs(stage).slice(0, 1),
						"--no-input",
						"deploy",
						"--yes",
						...directArgs(stage).slice(1),
					],
					env,
					says: ONLY,
				},
			];
		}),
		{
			name: "direct, the job, APP_RELEASE another commit",
			args: directArgs("production", "deploy", "--yes"),
			env: { ...job, APP_RELEASE: other },
			says: COMMIT,
		},
		{
			name: "direct, stage production with ALCHEMY_STAGE=preview",
			args: directArgs("production", "deploy", "--yes"),
			env: preview,
			says: "CLI stage must match ALCHEMY_STAGE",
		},
	];
}

function buildCliRefusals(envs: GuardEnvs): GuardCase[] {
	const { preview, production, other } = envs;
	return [
		{
			name: "guard, preview with PRODUCTION_DOMAIN",
			args: guardArgs("deploy", "--yes"),
			env: { ...preview, PRODUCTION_DOMAIN: "managed" },
			says: "PRODUCTION_DOMAIN applies only to the production stage.",
		},
		{
			name: "guard, preview, APP_RELEASE another commit",
			args: guardArgs("deploy", "--yes"),
			env: { ...preview, APP_RELEASE: other },
			says: COMMIT,
		},
		{
			name: "direct, preview, APP_RELEASE another commit",
			args: directArgs("preview", "deploy", "--yes"),
			env: { ...preview, APP_RELEASE: other },
			says: COMMIT,
		},
		{
			name: "guard, plan --yes",
			args: guardArgs("plan", "--yes"),
			env: preview,
			says: "--yes is allowed only for deploys.",
		},
		{
			name: "guard, an extra argument",
			args: guardArgs("deploy", "--yes", "--force"),
			env: preview,
			says: "Use plan or deploy",
		},
		{
			name: "guard, destroy",
			args: guardArgs("destroy"),
			env: preview,
			says: "Use plan or deploy",
		},
		...["staging", "isolated-preview", "Production", "pr-1", ""].map(
			(stage) => ({
				name: `guard, stage "${stage}"`,
				args: guardArgs("plan"),
				env: { ...preview, ALCHEMY_STAGE: stage },
				says: "Set ALCHEMY_STAGE to preview or production.",
			}),
		),
		{
			name: "guard, an unreadable account ID",
			args: guardArgs("plan"),
			env: { ...preview, CLOUDFLARE_ACCOUNT_ID: "the account" },
			says: "Set the approved CLOUDFLARE_ACCOUNT_ID",
		},
		{
			name: "guard, a release that is no commit",
			args: guardArgs("plan"),
			env: { ...preview, APP_RELEASE: "main" },
			says: "Set APP_RELEASE to the full reviewed commit SHA.",
		},
		{
			name: "guard, production, not the job, no account ID",
			args: guardArgs("deploy", "--yes"),
			env: without(production, "CLOUDFLARE_ACCOUNT_ID"),
			says: "Production deploys run only in",
		},
		{
			name: "guard, preview, APP_RELEASE another commit, no account ID",
			args: guardArgs("deploy", "--yes"),
			env: {
				...without(preview, "CLOUDFLARE_ACCOUNT_ID"),
				APP_RELEASE: other,
			},
			says: COMMIT,
		},
		{
			name: "guard, no token",
			args: guardArgs("plan"),
			env: without(preview, "CLOUDFLARE_API_TOKEN"),
			says: "An account-scoped CLOUDFLARE_API_TOKEN is required",
		},
		{
			name: "guard, no profile",
			args: guardArgs("plan"),
			env: without(preview, "ALCHEMY_PROFILE"),
			says: "Set ALCHEMY_PROFILE explicitly",
		},
	];
}

function buildDomainAndOpsRefusals(
	envs: GuardEnvs,
	notTheJob: [string, Env, string][],
): GuardCase[] {
	const { base, production, job } = envs;
	return [
		...notTheJob.map(([name, env, why]) => ({
			name: `domain move, ${name}`,
			args: domainArgs("move"),
			env,
			says: refusedIn("The move runs", why),
		})),
		...["rule-off", "rule-on", "block", "toString", ""].map((command) => ({
			name: `domain "${command}", the job itself`,
			args: domainArgs(command),
			env: job,
			says: USE_DOMAIN,
		})),
		...["inspect", "restore"].map((command) => ({
			name: `domain ${command} without a token`,
			args: domainArgs(command),
			env: without(production, "CLOUDFLARE_API_TOKEN"),
			says: "Set CLOUDFLARE_API_TOKEN",
		})),
		...[
			["CLOUDFLARE_API", "https://elsewhere.example"],
			["CLOUDFLARE_API", "http://127.0.0.1.example:80"],
			["GITHUB_API_URL", "http://127.0.0.1.example:80"],
		].map(([name = "", value = ""]) => ({
			name: `domain, ${name} at ${value}`,
			args: domainArgs("inspect"),
			env: { ...production, [name]: value },
			says: `${name} may only be the real one or on 127.0.0.1.`,
		})),
		...[
			["load-docket.ts", "no-such-file.json"],
			["signup-switch.ts", "open"],
			["report-docket.ts"],
		].flatMap(([script = "", ...rest]): GuardCase[] => [
			{
				name: `${script}, production without the approval`,
				args: [`scripts/${script}`, ...rest, "--stage", "production"],
				env: base,
				says: "Production is refused without --production-approved",
			},
			{
				name: `${script}, an unknown stage`,
				args: [`scripts/${script}`, ...rest, "--stage", "staging"],
				env: base,
				says: "--stage is preview or production.",
			},
		]),
		{
			name: "signup-switch.ts, production approved, without a token",
			args: ["scripts/signup-switch.ts", "open", ...APPROVED],
			env: without(base, "CLOUDFLARE_API_TOKEN"),
			says: "Set CLOUDFLARE_API_TOKEN",
		},
		{
			name: "await-docket.ts, a subdomain that is an address",
			args: ["scripts/await-docket.ts"],
			env: { ...job, WORKERS_SUBDOMAIN: "elsewhere.example/x" },
			says: "Set WORKERS_SUBDOMAIN",
		},
		{
			name: "await-docket.ts, another address",
			args: ["scripts/await-docket.ts"],
			env: {
				...job,
				WORKERS_SUBDOMAIN: "rehearsal",
				WORKERS_DEV_ORIGIN: "https://elsewhere.example",
			},
			says: "WORKERS_DEV_ORIGIN may only be",
		},
		{
			name: "a build on Cloudflare Workers Builds",
			args: ["node_modules/vite/bin/vite.js", "build"],
			env: { ...base, WORKERS_CI: "1" },
			says: "Cloudflare Workers Builds is not a release path here",
		},
	];
}

export function buildGuardCases(envs: GuardEnvs) {
	const notTheJob = buildNotTheJob(envs.job);
	const refused: GuardCase[] = [
		...buildGuardDeployRefusals(envs, notTheJob),
		...buildDirectDeployRefusals(envs, notTheJob),
		...buildCliRefusals(envs),
		...buildDomainAndOpsRefusals(envs, notTheJob),
	];
	const dirty: GuardCase[] = (
		[
			[
				"guard, preview, a dirty tree",
				guardArgs("deploy", "--yes"),
				envs.preview,
			],
			["guard, the job, a dirty tree", guardArgs("deploy", "--yes"), envs.job],
			[
				"direct, the job, a dirty tree",
				directArgs("production", "deploy", "--yes"),
				envs.job,
			],
		] as const
	).map(([name, args, env]) => ({
		name,
		args,
		env,
		says: "Deploy refused: commit or remove all uncommitted changes.",
	}));
	const allowed: GuardCase[] = (
		[
			[
				"guard, the job, the domain declared",
				guardArgs("deploy", "--yes"),
				envs.job,
			],
			[
				"guard, the job, the domain unmanaged",
				guardArgs("deploy", "--yes"),
				{ ...envs.job, PRODUCTION_DOMAIN: "unmanaged" },
			],
			[
				"guard, production plan from an agent session",
				guardArgs("plan"),
				{ ...envs.production, CLAUDECODE: "1" },
			],
			[
				"guard, preview deploy --yes",
				guardArgs("deploy", "--yes"),
				envs.preview,
			],
			["guard, preview plan", guardArgs("plan"), envs.preview],
			[
				"direct, preview plan, APP_RELEASE another commit",
				directArgs("preview", "plan"),
				{ ...envs.preview, APP_RELEASE: envs.other },
			],
		] as const
	).map(([name, args, env]) => ({ name, args, env, allowed: true }));
	return { refused, dirty, allowed };
}
