import { spawn, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import {
	createServer,
	type IncomingMessage,
	type ServerResponse,
} from "node:http";
import type { AddressInfo } from "node:net";
import { Miniflare } from "miniflare";
import { type BundleFile, root } from "./harness";
import { BATCH_WORKER, type Rows } from "./local-d1";

declare const Bun: {
	Transpiler: new (options: {
		loader: "ts";
	}) => { transformSync(code: string): string };
};

export const ACCOUNT = "acc0".repeat(8);
export const DATABASE = "dbdbdbdb-1111-4222-8333-dbdbdbdbdbdb";
export const TOKEN = "cfut_rehearsal0token0of0nobody";
export const SESSION = "session0token0of0nobody";
export const SUBDOMAIN = "subdomain0of0nobody";
export const COMMIT = "c0".repeat(20);
export const PRIVATE = [ACCOUNT, DATABASE, TOKEN, SESSION, SUBDOMAIN];
export const APPROVED = [
	"--stage",
	"production",
	"--production-approved",
	COMMIT,
];

export const sleep = (ms: number) =>
	new Promise((resolve) => setTimeout(resolve, ms));

export interface Asked {
	binding: string;
	statements: number;
	load: boolean;
}

export interface Play {
	gather?: number;
	drop?: boolean;
	spoil?: boolean;
	until?: string;
	aged?: number;
}

export interface Account {
	noWorker?: true;
	appEnv?: string;
	release?: string;
	bindings?: object[];
	name?: string;
	uuid?: string;
	twoAccounts?: true;
}

const RELAY = `import proxy from "./scripts/remote-proxy-worker.js";
let log = [];
let play = {};
let gathered = 0;
export default {
	async fetch(request, env) {
		if (new URL(request.url).pathname === "/control") {
			const seen = log;
			play = await request.json();
			log = [];
			gathered = 0;
			return Response.json(seen);
		}
		const binding = request.headers.get("MF-Binding");
		let load = false;
		if (binding && request.method === "POST") {
			const sent = JSON.parse(await request.clone().text());
			const statements = Array.isArray(sent) ? sent : [sent];
			load = statements.some(({ sql }) => sql.startsWith("INSERT INTO releases"));
			log.push({ binding, statements: statements.length, load });
			if (load && play.gather) {
				gathered += 1;
				while (gathered < play.gather) await scheduler.wait(5);
			}
			if (load && play.aged) {
				const [first] = statements;
				first.params[9] = new Date(Date.parse(first.params[9]) - play.aged * 1000).toISOString();
				request = new Request(request, { body: JSON.stringify(statements) });
			}
			if (play.aged && statements[0].sql.startsWith("UPDATE settings")) {
				statements[0].params[1] -= play.aged;
				request = new Request(request, { body: JSON.stringify(sent) });
			}
			if (load && play.spoil) {
				statements.splice(-2, 0, { sql: "INSERT INTO items (id) VALUES (NULL)", params: [] });
				request = new Request(request, { body: JSON.stringify(statements) });
			}
		}
		const response = await proxy.fetch(request, {
			DB: env.__D1_BETA__DB,
			UNTIL: play.until ?? String(Date.now() + 600_000),
		});
		if (!load || !play.drop) return response;
		await response.text();
		return new Response("the answer is lost", { status: 502 });
	},
};`;

export function changed(bundle: BundleFile, year: number) {
	const next = structuredClone(bundle);
	next.generated_at = `${year}-01-01T00:00:00Z`;
	for (const item of next.items) item.outcome = `${item.outcome} (${year})`;
	return next;
}

export const content = (dumped: string) =>
	JSON.stringify((JSON.parse(dumped) as unknown[]).slice(1, 5));

export const countsOf = (bundle: BundleFile) =>
	`${bundle.items.length} items, ${bundle.meetings.length} meetings, ${bundle.towns.length} towns, ${bundle.sources.reduce((sum, { boards }) => sum + boards.length, 0)} boards`;

function handleWorkerSettings(
	script: string,
	account: Account,
	ok: (result: unknown) => void,
	refuse: (status: number, code: number, message: string) => void,
) {
	const stage = script.replace("civic-docket-", "");
	if (account.noWorker) return refuse(404, 10007, "no such Worker");
	return ok({
		bindings: account.bindings ?? [
			{ type: "plain_text", name: "APP_ENV", text: account.appEnv ?? stage },
			{
				type: "plain_text",
				name: "APP_RELEASE",
				text: account.release ?? COMMIT,
			},
			{ type: "d1", name: "DB", id: DATABASE },
			{ type: "secret_text", name: "SIGNUP_CLIENT_KEY" },
		],
	});
}

function createApiHandler(state: {
	account: Account;
	requests: string[];
	uploaded: string;
	apiOrigin: string;
}) {
	return async (request: IncomingMessage, response: ServerResponse) => {
		const chunks: Buffer[] = [];
		for await (const chunk of request) chunks.push(chunk as Buffer);
		const path = (request.url ?? "").replace("/client/v4", "");
		const send = (status: number, body: unknown) => {
			response.writeHead(status, { "Content-Type": "application/json" });
			response.end(JSON.stringify(body));
		};
		const ok = (result: unknown) =>
			send(200, { success: true, errors: [], messages: [], result });
		const refuse = (status: number, code: number, message: string) =>
			send(status, {
				success: false,
				errors: [{ code, message }],
				messages: [],
				result: null,
			});
		state.requests.push(`${request.method} ${path.split("?")[0]}`);
		if (path === "/exchange") {
			response.writeHead(400, { "Content-Type": "text/html" });
			return response.end(
				"<title>Invalid Workers Preview configuration</title>",
			);
		}
		if (request.headers.authorization !== `Bearer ${TOKEN}`)
			return refuse(403, 10000, "Authentication error");
		if (path.startsWith("/accounts?"))
			return ok([
				{ id: ACCOUNT },
				...(state.account.twoAccounts ? [{ id: "e".repeat(32) }] : []),
			]);
		const script =
			/^\/accounts\/\w+\/workers\/scripts\/([\w-]+)\/settings$/.exec(path)?.[1];
		if (script) return handleWorkerSettings(script, state.account, ok, refuse);
		if (path === `/accounts/${ACCOUNT}/d1/database/${DATABASE}`)
			return ok({
				uuid: state.account.uuid ?? DATABASE,
				name:
					state.account.name ??
					"civic-docket-Database-preview-abcdefgh23456789",
			});
		if (path === `/accounts/${ACCOUNT}/workers/subdomain/edge-preview`)
			return ok({
				exchange_url: `${state.apiOrigin}/exchange`,
				token: SESSION,
			});
		if (path === `/accounts/${ACCOUNT}/workers/subdomain`)
			return ok({ subdomain: SUBDOMAIN });
		if (/\/workers\/scripts\/[\w-]+\/edge-preview$/.test(path)) {
			if (request.headers["cf-preview-upload-config-token"] !== SESSION)
				return refuse(403, 10000, "not the session's token");
			state.uploaded = `${path}\n${Buffer.concat(chunks).toString("latin1")}`;
			return refuse(403, 10000, "the rehearsal goes no further");
		}
		return refuse(404, 7003, "unexpected call");
	};
}

async function startCloudMiniflare(scratch: string) {
	const migrated = spawnSync(
		`${root}node_modules/.bin/wrangler`,
		["d1", "migrations", "apply", "DB", "--local", "--persist-to", scratch],
		{
			cwd: root,
			encoding: "utf8",
			env: { ...process.env, CI: "1", WRANGLER_SEND_METRICS: "false" },
		},
	);
	if (migrated.status !== 0)
		throw new Error(`${migrated.stdout}${migrated.stderr}`);
	const id = "00000000-0000-0000-0000-000000000001";
	const cloud = new Miniflare({
		host: "127.0.0.1",
		port: 0,
		d1Persist: `${scratch}/v3/d1`,
		workers: [
			{
				name: "edge",
				compatibilityDate: "2025-04-28",
				modules: [
					{ type: "ESModule", path: "relay.js", contents: RELAY },
					{
						type: "ESModule",
						path: "scripts/remote-proxy-worker.js",
						contents: new Bun.Transpiler({ loader: "ts" }).transformSync(
							readFileSync(`${root}scripts/remote-proxy-worker.ts`, "utf8"),
						),
					},
					{
						type: "ESModule",
						path: "node_modules/wrangler/wrangler-dist/ProxyServerWorker.js",
						contents: readFileSync(
							`${root}node_modules/wrangler/wrangler-dist/ProxyServerWorker.js`,
							"utf8",
						),
					},
				],
				d1Databases: { __D1_BETA__DB: id },
			},
			{
				name: "ops",
				compatibilityDate: "2026-01-14",
				modules: true,
				d1Databases: { DB: id },
				script: BATCH_WORKER,
			},
		],
	});
	return { cloud, cloudOrigin: (await cloud.ready).origin };
}

function makeScriptRunner(
	scratch: string,
	apiOrigin: string,
	cloudOrigin: string,
	everything: string[],
) {
	let files = 0;
	const start = (
		script: string,
		args: string[],
		env: Record<string, string>,
	) => {
		const clock = env.REHEARSAL_SKEW
			? ["--preload", "./scripts/rehearsal-clock.ts"]
			: [];
		const child = spawn(
			process.execPath,
			[...clock, `scripts/${script}.ts`, ...args],
			{
				cwd: root,
				detached: true,
				stdio: ["ignore", "pipe", "pipe"],
				env: {
					PATH: process.env.PATH ?? "",
					HOME: scratch,
					CLOUDFLARE_API: apiOrigin,
					CLOUDFLARE_API_TOKEN: TOKEN,
					D1_PROXY: cloudOrigin,
					...env,
				},
			},
		);
		let said = "";
		const kill = () => {
			try {
				process.kill(-(child.pid as number), "SIGKILL");
			} catch {
				// It had ended.
			}
		};
		const late = setTimeout(kill, 120_000);
		const ended = new Promise<{ ok: boolean; said: string }>((resolve) => {
			for (const stream of [child.stdout, child.stderr])
				stream.on("data", (chunk: Buffer) => {
					said += chunk.toString();
				});
			child.on("close", (code) => {
				clearTimeout(late);
				everything.push(said);
				resolve({ ok: code === 0, said: said.trim() });
			});
		});
		return { ended, said: () => said, kill };
	};
	const run = (
		script: string,
		args: string[],
		env: Record<string, string> = {},
	) => start(script, args, env).ended;
	const fileOf = (bundle: unknown) => {
		const path = `${scratch}/bundle-${files++}.json`;
		writeFileSync(path, JSON.stringify(bundle));
		return path;
	};
	const load = (
		bundle: unknown,
		args: string[] = ["--stage", "preview"],
		env?: Record<string, string>,
	) => run("load-docket", [fileOf(bundle), ...args], env);
	return { start, run, fileOf, load };
}

export async function createLoadHarness() {
	const scratch = `${root}.smoke/load-${randomUUID()}`;
	mkdirSync(scratch, { recursive: true });
	const state = {
		account: {} as Account,
		requests: [] as string[],
		uploaded: "",
		apiOrigin: "",
	};
	const api = createServer(createApiHandler(state));
	await new Promise<void>((resolve) =>
		api.listen(0, "127.0.0.1", () => resolve()),
	);
	state.apiOrigin = `http://127.0.0.1:${(api.address() as AddressInfo).port}`;
	const { cloud, cloudOrigin } = await startCloudMiniflare(scratch);
	const everything: string[] = [];
	const runner = makeScriptRunner(
		scratch,
		state.apiOrigin,
		cloudOrigin,
		everything,
	);

	const control = async (play: Play = {}) => {
		const response = await fetch(`${cloudOrigin}/control`, {
			method: "POST",
			body: JSON.stringify(play),
			keepalive: false,
		});
		return (await response.json()) as Asked[];
	};

	const sql = async (statement: string): Promise<Rows> => {
		const response = await fetch(cloudOrigin, {
			method: "POST",
			headers: { "MF-Route-Override": "ops" },
			body: JSON.stringify([[statement, []]]),
			keepalive: false,
		});
		if (!response.ok) throw new Error(await response.text());
		const [result] = (await response.json()) as { rows: Rows }[];
		return result?.rows ?? [];
	};

	const dump = async () => {
		const all = [];
		for (const table of [
			"releases",
			"towns",
			"boards",
			"meetings",
			"items",
			"withdrawn_items",
			"settings",
			"signups",
		])
			all.push(await sql(`SELECT * FROM ${table} ORDER BY 1, 2`));
		return JSON.stringify(all);
	};

	const stop = async () => {
		api.closeAllConnections();
		api.close();
		await cloud.dispose();
		rmSync(scratch, { recursive: true, force: true });
	};

	return {
		state,
		cloudOrigin,
		everything,
		control,
		sql,
		dump,
		...runner,
		stop,
	};
}

export type LoadHarness = Awaited<ReturnType<typeof createLoadHarness>>;
