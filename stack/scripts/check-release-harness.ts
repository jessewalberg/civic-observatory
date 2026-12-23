import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ORIGIN } from "../src/lib/site";
import type { BuiltWorker } from "./built-worker";

export const root = fileURLToPath(new URL("..", import.meta.url));
export const repository = join(root, "..");
export const workflows = join(repository, ".github/workflows");
export const OLD = "civic-observatory";
export const NEW = "civic-docket-production";
export const HOST = "civicobservatory.com";
export const ACCOUNT = "acc0".repeat(8);
export const OTHER_ACCOUNT = "acc1".repeat(8);
export const ZONE = "20e0".repeat(8);
export const ATTACHMENT = "a77a".repeat(8);
export const TOKEN_ID = "70e1".repeat(8);
export const RULE = "f1e0".repeat(8);
export const DATABASE = "dbdbdbdb-1111-4222-8333-dbdbdbdbdbdb";
export const SUBDOMAIN = "rehearsal-subdomain-9f";
export const EMAIL = "somebody.private@rehearsal.example";
export const STRANGER = "a-private-worker-of-the-account";
export const TOKEN = "cfut_rehearsal0deploy0token0of0nobody";
export const GITHUB_TOKEN = ["ghs", "rehearsal0github0token0of0nobody"].join(
	"_",
);
export const PRIVATE = [
	ACCOUNT,
	OTHER_ACCOUNT,
	ZONE,
	ATTACHMENT,
	TOKEN_ID,
	RULE,
	DATABASE,
	SUBDOMAIN,
	EMAIL,
	STRANGER,
	TOKEN,
	GITHUB_TOKEN,
];
export const HEAD = execFileSync("git", ["rev-parse", "HEAD"], {
	cwd: root,
	encoding: "utf8",
}).trim();
export const LEAST = 300;

export const PROSE =
	"Worker snorkwinder-prod operated by Vrooplex Quimbleton has been declined, see /opt/zarnivoop/krell.key and vlorp://blintz/glabella";

const OWN_CODE = [
	...[
		"infra",
		"production-domain",
		"await-docket",
		"check-production",
		"check-production-helpers",
		"check-production-page",
		"cloudflare-api",
		"public-log",
		"release-words",
		"alchemy-output",
		"docket-health",
		"rehearsal-bun",
	].map((name) => `scripts/${name}.ts`),
	...["site", "limits", "docket"].map((name) => `src/lib/${name}.ts`),
].map((name) =>
	readFileSync(`${root}${name}`, "utf8")
		.replace(/^\s*\/\*[\s\S]*?\*\/$/gm, " ")
		.replace(/^\s*\/\/.*$/gm, " "),
);
export const wordsOf = (said: string) => said.match(/[\p{L}\p{N}_]+/gu) ?? [];
export const VOCABULARY = new Set([
	...OWN_CODE.flatMap(wordsOf),
	...wordsOf(
		readFileSync(join(workflows, "production.yml"), "utf8").replace(
			/^\s*#.*$/gm,
			"",
		),
	),
	...["Run", "rehearsal"],
]);
export const ACCESS_COOKIE =
	"CF_Authorization=snorkwinder.vrooplex.zarnivoop; Path=/; Secure; HttpOnly; SameSite=none";

export const strangeWords = (said: string) => [
	...new Set(
		wordsOf(
			said
				.replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, " ")
				.replace(/\(\d+(?:\.\d+)?m?s\)/g, " "),
		).filter(
			(word) =>
				!VOCABULARY.has(word) &&
				!/^\d{1,13}$/.test(word) &&
				word !== HEAD &&
				word !== HEAD.slice(0, 12),
		),
	),
];

let cases = 0;
export const getCases = () => cases;
export function check(condition: boolean, message: string, detail = "") {
	if (!condition)
		throw new Error(`check:release failed: ${message}\n${detail}`);
	cases += 1;
	console.log(`ok - ${message}`);
}

export interface Reply {
	status: number;
	headers: Record<string, string>;
	cookies?: string[];
	body: string | Buffer;
	delayMs?: number;
}
export interface Asked {
	method: string;
	path: string;
	headers: Record<string, string | string[] | undefined>;
	body: Buffer;
}

export const closers: (() => void)[] = [];
export async function listen(answer: (asked: Asked) => Promise<Reply>) {
	const server = createServer(async (incoming, outgoing) => {
		const chunks: Buffer[] = [];
		for await (const chunk of incoming) chunks.push(chunk as Buffer);
		try {
			const reply = await answer({
				method: incoming.method ?? "GET",
				path: incoming.url ?? "/",
				headers: incoming.headers,
				body: Buffer.concat(chunks),
			});
			if (reply.delayMs)
				await new Promise((resolve) => setTimeout(resolve, reply.delayMs));
			const { "set-cookie": own, ...headers } = reply.headers;
			const cookies = [
				...(own === undefined ? [] : [own]),
				...(reply.cookies ?? []),
			];
			outgoing.writeHead(
				reply.status,
				cookies.length ? { ...headers, "Set-Cookie": cookies } : headers,
			);
			outgoing.end(incoming.method === "HEAD" ? undefined : reply.body);
		} catch {
			outgoing.writeHead(500);
			outgoing.end();
		}
	});
	await new Promise<void>((resolve) =>
		server.listen(0, "127.0.0.1", () => resolve()),
	);
	closers.push(() => {
		server.closeAllConnections();
		server.close();
	});
	return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

export async function freePort() {
	const server = createServer();
	await new Promise<void>((resolve) =>
		server.listen(0, "127.0.0.1", () => resolve()),
	);
	const { port } = server.address() as AddressInfo;
	await new Promise((resolve) => server.close(resolve));
	return port;
}

export const json = (status: number, body: unknown): Reply => ({
	status,
	headers: { "Content-Type": "application/json" },
	body: JSON.stringify(body),
});

let caller = 0;
const heads = new Map<string, Promise<Reply>>();
export const fromWorker = (
	worker: BuiltWorker,
	asked: Asked,
): Promise<Reply> => {
	if (asked.method !== "HEAD") return askWorker(worker, asked);
	const key = `${worker.base()} ${asked.path}`;
	const reply = heads.get(key) ?? askWorker(worker, asked);
	heads.set(key, reply);
	return reply;
};

async function askWorker(worker: BuiltWorker, asked: Asked): Promise<Reply> {
	caller = (caller + 1) % 60_000;
	const passed = Object.fromEntries(
		["accept", "content-type", "x-tsr-serverfn", "sec-fetch-site"]
			.map((name) => [name, asked.headers[name]])
			.filter(([, value]) => typeof value === "string"),
	) as Record<string, string>;
	const response = await worker.send(asked.path, {
		method: asked.method,
		headers: {
			...passed,
			...(asked.headers.origin ? { origin: worker.base() } : {}),
			"CF-Connecting-IP": `198.18.${Math.floor(caller / 250)}.${caller % 250}`,
		},
		body: asked.method === "POST" ? asked.body.toString() : undefined,
	});
	const headers = Object.fromEntries(response.headers);
	for (const name of [
		"content-encoding",
		"content-length",
		"transfer-encoding",
	])
		delete headers[name];
	return {
		status: response.status,
		headers,
		body: Buffer.from(await response.arrayBuffer()),
	};
}

export type Breaks = (
	path: string,
	reply: Reply,
	method: string,
	accept?: string,
) => Reply;
export const forBrowsers =
	(breaks: Breaks): Breaks =>
	(path, reply, method, accept) =>
		accept?.includes("text/html") ? breaks(path, reply, method) : reply;
export const at =
	(path: string | RegExp, change: (reply: Reply) => Partial<Reply>): Breaks =>
	(asked, reply) =>
		(typeof path === "string" ? asked === path : path.test(asked))
			? { ...reply, ...change(reply) }
			: reply;
export const header = (name: string, value?: string) => (reply: Reply) => {
	const headers = { ...reply.headers };
	if (value === undefined) delete headers[name];
	else headers[name] = value;
	return { headers };
};
export const text = (from: string | RegExp, to: string) => (reply: Reply) => {
	const body = reply.body.toString("utf8");
	return {
		body:
			typeof from === "string"
				? body.replaceAll(from, to)
				: body.replace(from, to),
	};
};
export const status = (code: number) => () => ({ status: code });
export const headerOf =
	(name: string, from: string | RegExp, to: string) => (reply: Reply) =>
		header(name, (reply.headers[name] ?? "").replace(from, to))(reply);
export const docket = (change: Record<string, unknown> | null) =>
	at("/api/health", (reply) => {
		const said = JSON.parse(reply.body.toString()) as { docket: object };
		return {
			body: JSON.stringify({
				...said,
				docket: change && { ...said.docket, ...change },
			}),
		};
	});

export const running = new Set<ChildProcess>();
export function start(
	command: string,
	args: string[],
	env: Record<string, string | undefined>,
	cwd = root,
	ack = false,
) {
	const child = spawn(command, args, {
		cwd,
		env,
		detached: true,
		stdio: ["pipe", "pipe", "pipe"],
	});
	if (!ack) child.stdin.end();
	running.add(child);
	const done = new Promise<{
		code: number | null;
		output: string;
		settled: number;
		exited: number;
	}>((resolve) => {
		let output = "";
		let settled = Number.NaN;
		let exited = Number.NaN;
		for (const stream of [child.stdout, child.stderr])
			stream.on("data", (chunk) => {
				output += chunk;
				if (Number.isNaN(settled) && String(chunk).includes("not settled yet"))
					settled = performance.now();
				if (!Number.isNaN(settled) && !child.stdin.writableEnded)
					child.stdin.end("settled\n");
			});
		child.on("exit", () => {
			exited = performance.now();
		});
		child.on("close", (code) => {
			running.delete(child);
			resolve({ code, output, settled, exited });
		});
	});
	const kill = () => {
		try {
			if (child.pid) process.kill(-child.pid, "SIGKILL");
		} catch {
			// Already gone.
		}
	};
	return { done, kill };
}

export interface Case {
	name: string;
	mode: string;
	where: string;
	url: () => Promise<string>;
	env?: Record<string, string>;
	says: string;
	passes?: true;
	within?: number;
}

export async function runCases(all: Case[]) {
	await runPool(
		all.filter(({ within }) => within === undefined),
		5,
	);
	await runPool(
		all.filter(({ within }) => within !== undefined),
		1,
	);
}

async function runPool(all: Case[], workers: number) {
	const next = all.values();
	await Promise.all(
		Array.from({ length: workers }, async () => {
			for (const {
				name,
				mode,
				where,
				url,
				env,
				says,
				passes,
				within,
			} of next) {
				const address = await url();
				const { code, output, settled, exited } = await start(
					process.execPath,
					["scripts/check-production.ts", where === "" ? address : where, mode],
					{
						PATH: process.env.PATH,
						HOME: process.env.HOME,
						APP_RELEASE: HEAD,
						WORKERS_SUBDOMAIN: SUBDOMAIN,
						GITHUB_ACTIONS: "true",
						...(where === "workers.dev" ? { WORKERS_DEV_ORIGIN: address } : {}),
						...(where === ORIGIN ? { SITE_ORIGIN: address } : {}),
						...env,
					},
				).done;
				const strange = strangeWords(output.replace(/^::add-mask::.*$/gm, ""));
				const gaveUp = exited - settled;
				if (within !== undefined)
					console.log(`${name}: ${Math.round(gaveUp)} ms`);
				check(
					(within === undefined || gaveUp <= within) &&
						code === (passes ? 0 : 1) &&
						output.includes(says) &&
						strange.length === 0,
					name,
					`exit ${code}, expected to say: ${says}; words that are not ours: ${strange.join(" ")}\n${output}`,
				);
			}
		}),
	);
}

async function checkAlchemyLogShapes(
	ran: (code: string, env?: Record<string, string>) => Promise<string>,
) {
	const lines = [
		"Deploy · production",
		"Plan: 1 to update, 1 to noop, 2 binding changes",
		"[Website] updated (3.4s)",
		"[Website/DB] update",
		"Failed: 0 succeeded, 2 failed (900ms)",
	];
	const not = [
		"Deploy · vrooplex",
		"Deploy · production ",
		" Loading stack state",
		"Plan: 1 to update, vrooplex",
		"Plan: 123456789012 to create",
		"[Vrooplex] create",
		"[Website/VROOPLEX] create",
		"[Website] created (Vrooplex)",
		"[Website] created — Vrooplex",
		"Loading stack state\u2028Vrooplex",
		"Done: 3 succeeded (24.0s) Vrooplex",
		"",
	];
	const shape = `const line = (text) => String(allowed("[13:39:47.381] INFO: " + text) ?? "(hidden)");`;
	check(
		(await ran(
			`log.publicOutput(); ${shape} log.say(log.list(${JSON.stringify(lines)}.map((text) => allowed("[13:39:47.381] INFO: " + text) ?? log.told\`hidden\`), log.told\`|\`)); ${JSON.stringify(not)}.forEach((text) => { if (allowed("[13:39:47.381] INFO: " + text)) log.say(log.told\`through\`) }); if (allowed("Loading stack state")) log.say(log.told\`through\`)`,
		)) === `${lines.join("|")}\n`,
		"Alchemy's lines are let through by their whole shape and with known names alone",
	);
}

export async function publicLog() {
	check(
		!wordsOf(PROSE).some(
			(word) =>
				VOCABULARY.has(word) &&
				/^(?:snorkwinder|Vrooplex|Quimbleton|zarnivoop|krell|vlorp|blintz|glabella)$/.test(
					word,
				),
		),
		"the words of the stand-ins' prose are not in the release's own code",
	);
	const ran = async (
		code: string,
		env: Record<string, string> = { GITHUB_ACTIONS: "true" },
	) => {
		const { output } = await start(
			process.execPath,
			[
				"-e",
				`import * as log from "./scripts/public-log.ts"; import { allowed } from "./scripts/alchemy-output.ts"; ${code}`,
			],
			{ PATH: process.env.PATH, HOME: process.env.HOME, ...env },
		).done;
		return output;
	};
	const loud = `console.log("${PROSE}"); console.error("${PROSE}"); process.stdout.write("${PROSE}"); process.stderr.write("${PROSE}");`;
	const unexpected = "An error nobody expected (Error).\n";
	check(
		(await ran(`log.publicOutput(); ${loud}`)) === "",
		"in a run, nothing but a line of ours is printed, whoever prints",
	);
	check(
		(await ran(`log.publicOutput(); ${loud} throw new Error("${PROSE}")`)) ===
			unexpected,
		"an error nobody caught is its class alone",
	);
	check(
		(await ran(
			`log.publicOutput(); Promise.reject(new Error("${PROSE}")); setTimeout(() => {}, 200)`,
		)) === unexpected,
		"and so is a promise nobody waited for",
	);
	check(
		(await ran(
			`log.publicOutput(); setTimeout(() => { class Vrooplex extends TypeError { name = "Vrooplex" } throw new Vrooplex("${PROSE}") })`,
		)) === unexpected,
		"a class of somebody's is not named",
	);
	check(
		(await ran(
			`log.publicOutput(); log.complain(new Error("${PROSE}"), log.told\`The step failed.\`)`,
		)) === "The step failed. (Error)\n",
		"an error that is not ours is said in our words",
	);
	check(
		(await ran(
			`log.publicOutput(); log.say(log.told\`a \${"${PROSE}"} \${{ toString: () => "${PROSE}" }} \${["${PROSE}"]} \${null} \${1.5} \${NaN} \${7} \${log.word("${PROSE}")} \${log.word("production")} \${log.commit("${PROSE}")} \${log.instant(NaN)}.\`)`,
		)) ===
			"a ? ? ? ? ? ? 7 another one production another commit an unknown time.\n",
		"a line has nothing in it but text of ours, whole numbers and known names",
	);
	check(
		(await ran(
			`log.publicOutput(); for (const value of ["x\\n::set-env name=A::vrooplex", "Vrooplex Quimbleton", "a".repeat(65), ""]) log.mask(value); log.mask("${ACCOUNT}"); log.mask("${ACCOUNT}")`,
		)) === `::add-mask::${ACCOUNT}\n`,
		"a mask is one word, once, and never a line of somebody's",
	);
	check(
		(await ran(`log.publicOutput(); log.keep("${PROSE}")`, {
			GITHUB_ACTIONS: "true",
			TMPDIR: "/nowhere",
		})) === "",
		"in a run nothing is kept",
	);
	await checkAlchemyLogShapes(ran);
}
