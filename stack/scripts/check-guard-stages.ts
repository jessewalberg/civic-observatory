import { readFileSync } from "node:fs";
import { CALLS } from "../src/lib/limits";
import { ALCHEMY_COMPATIBILITY } from "./alchemy-build";

export interface Declared {
	resources: Record<string, string>;
	props: Record<string, Record<string, unknown>>;
	output: unknown;
	name: string;
	main: string;
	domain: unknown;
	workersDev: unknown;
	crons: unknown;
	assets: unknown;
	accessName: unknown;
	access: unknown;
	observability: {
		logs?: { invocationLogs?: boolean };
		traces?: { enabled?: boolean };
	};
	compatibility: { date?: string; flags?: string[] };
	env: Record<string, unknown>;
}

const same = (one: unknown, other: unknown) =>
	JSON.stringify(one) === JSON.stringify(other);

function singleStageFacts(
	live: Declared,
	first: Declared,
	preview_: Declared,
): [string, boolean][] {
	return [
		[
			"production: its own Worker, on civicobservatory.com only, with workers.dev off",
			live.name === "civic-docket-production" &&
				live.domain === "civicobservatory.com" &&
				live.workersDev === false,
		],
		[
			"production, the first cutover's first apply: the same stage without the domain, on workers.dev without version previews",
			first.domain === null &&
				same(first.workersDev, { enabled: true, previewsEnabled: false }) &&
				same(first.resources, live.resources) &&
				same(first.env, live.env),
		],
		[
			"production: public, with no Access application, policy or token",
			live.access === null &&
				!JSON.stringify(live.resources).includes("Access"),
		],
		[
			"production: its database is retained whatever happens to its declaration",
			live.resources.Database === "Cloudflare.D1Database, retain",
		],
		[
			"preview: its own Worker behind one Access policy, version previews too, which admits the service token and nobody else",
			preview_.name === "civic-docket-preview" &&
				preview_.accessName === "civic-docket-preview (systems only)" &&
				preview_.domain === null &&
				same(preview_.access, {
					previews: true,
					policies: [["non_identity", "serviceToken"]],
				}),
		],
	];
}

function sharedStageFacts(
	root: string,
	head: string,
	live: Declared,
	preview_: Declared,
): [string, boolean][] {
	const both = [live, preview_];
	const bindings = (stage: "preview" | "production") => ({
		APP_ENV: stage,
		APP_RELEASE: head,
		DB: "Cloudflare.D1Database",
		REQUEST_RECORDS: "Cloudflare.AnalyticsEngine.Dataset civic_docket_requests",
		SIGNUP_CLIENT_KEY: "SignupClientKey.text",
		[CALLS.binding]: {
			namespaceId: stage === "production" ? "860301" : "860311",
			simple: { limit: 60, period: 60 },
		},
	});
	const local = JSON.parse(
		readFileSync(`${root}wrangler.jsonc`, "utf8").replace(/^\s*\/\/.*$/gm, ""),
	) as {
		compatibility_date: string;
		compatibility_flags: string[];
		assets: { run_worker_first: string[] };
		main: string;
	};
	return [
		[
			"both: exactly the bindings the README names, the key minted by the stage, one counter of its own each; no LOCAL_TODAY",
			same(live.env, bindings("production")) &&
				same(preview_.env, bindings("preview")) &&
				!same(CALLS.namespace.production, CALLS.namespace.preview),
		],
		[
			"both: the same resources under the same logical IDs; no bucket, queue, email, model or cron",
			same(Object.keys(live.resources), [
				"Database",
				"SignupClientKey",
				"Website",
			]) &&
				same(Object.keys(preview_.resources), [
					"Database",
					"SignupClientKey",
					"Verifier",
					"Website",
					"Website/Access",
				]) &&
				both.every(({ crons }) => crons === null),
		],
		[
			"both: the sign-up key has 32 bytes, and the database the migrations of this folder",
			both.every(
				({ props }) =>
					props.SignupClientKey?.bytes === 32 &&
					same(props.Database, { migrations: "./migrations" }),
			),
		],
		[
			"both: no invocation logs and no traces, which hold URLs and addresses",
			both.every(
				({ observability }) =>
					observability.logs?.invocationLogs === false &&
					observability.traces?.enabled === false,
			),
		],
		[
			"both: the Worker first for robots.txt, and the entry, compatibility and settings the checks build and run with",
			both.every(
				({ assets, main, compatibility }) =>
					same(assets, { runWorkerFirst: local.assets.run_worker_first }) &&
					same(local.assets.run_worker_first, ["/robots.txt"]) &&
					main === local.main &&
					same(compatibility, {
						date: local.compatibility_date,
						flags: local.compatibility_flags,
					}) &&
					same(compatibility, {
						date: ALCHEMY_COMPATIBILITY.compatibilityDate,
						flags: ALCHEMY_COMPATIBILITY.compatibilityFlags,
					}),
			),
		],
		[
			"both: what Alchemy prints at the end holds the stage and the commit and no ID or address",
			same(live.output, { environment: "production", release: head }) &&
				same(preview_.output, { environment: "preview", release: head }),
		],
	];
}

export function stageFacts(
	root: string,
	head: string,
	live: Declared,
	first: Declared,
	preview_: Declared,
): [string, boolean][] {
	return [
		...singleStageFacts(live, first, preview_),
		...sharedStageFacts(root, head, live, preview_),
	];
}
