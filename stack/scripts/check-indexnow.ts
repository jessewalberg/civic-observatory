// `bun run check:indexnow` (stack/README.md, "Telling search engines"; no unit
// tests, Jesse 2026-10-09): the IndexNow key file and the sender. The built Worker
// runs in local workerd with production's bindings and the fixture or DOCKET_BUNDLE
// loaded, and the sender runs as the operator runs it, against a local relay and a
// local stand-in for IndexNow. Nothing reaches IndexNow, civicobservatory.com or
// any other host: every refusal names a `.invalid` host or a local one.
//
//   STACK_INDEXNOW_PORT=<free port> bun run check:indexnow
import { spawn } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { INDEXNOW_KEY, KEY_LOCATION, KEY_PATH } from "../src/lib/indexnow";
import { ORIGIN } from "../src/lib/site";
import { type BuiltWorker, startBuiltWorker } from "./built-worker";
import { buildRefusals, type FakeConfig } from "./check-indexnow-refusals";
import { checks, loadInto, readBundleFile, root, slug } from "./harness";

const HOST = new URL(ORIGIN).hostname;
const port = Number(process.env.STACK_INDEXNOW_PORT ?? 4315);
const KEY_FILE = /^[0-9a-f]{32}\.txt$/;
const { expect, done } = checks("check:indexnow");

/** A server on 127.0.0.1 and a free port. */
async function listen(
	handle: Parameters<typeof createServer>[1],
): Promise<{ server: Server; origin: string }> {
	const server = createServer(handle);
	await new Promise<void>((doneListen) =>
		server.listen(0, "127.0.0.1", doneListen),
	);
	return {
		server,
		origin: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
	};
}

interface Received {
	method: string;
	path: string;
	type: string;
	body: string;
}
const received: Received[] = [];
const indexNow = await listen((request, response) => {
	let body = "";
	request.setEncoding("utf8");
	request.on("data", (chunk: string) => {
		body += chunk;
	});
	request.on("end", () => {
		received.push({
			method: request.method ?? "",
			path: request.url ?? "",
			type: request.headers["content-type"] ?? "",
			body,
		});
		response.writeHead(202, { "Content-Type": "text/plain" });
		response.end("stand-in accepted");
	});
});

let fake: FakeConfig = {
	key: [200, "text/plain", INDEXNOW_KEY],
	sitemap: [200, ""],
};
let fakeAsked = 0;
const fakeSite = await listen((request, response) => {
	fakeAsked += 1;
	const path = new URL(request.url ?? "/", "http://x").pathname;
	if (path === KEY_PATH) {
		response.writeHead(fake.key[0], { "Content-Type": fake.key[1] });
		response.end(fake.key[2]);
	} else if (path === "/sitemap.xml") {
		response.writeHead(fake.sitemap[0], {
			"Content-Type": "application/xml",
			...(fake.sitemap[2] ?? {}),
		});
		response.end(fake.sitemap[1]);
	} else {
		response.writeHead(404, { "Content-Type": "text/plain" });
		response.end("not found");
	}
});

function sender(args: string[], env: Record<string, string>) {
	return new Promise<{ code: number; out: string; err: string }>((resolve) => {
		const run = spawn(
			process.execPath,
			["scripts/submit-indexnow.ts", ...args],
			{
				cwd: root,
				env: {
					PATH: process.env.PATH ?? "",
					HOME: process.env.HOME ?? "",
					...env,
				},
				timeout: 60_000,
			},
		);
		let out = "";
		let err = "";
		run.stdout.on("data", (chunk: Buffer) => {
			out += chunk.toString("utf8");
		});
		run.stderr.on("data", (chunk: Buffer) => {
			err += chunk.toString("utf8");
		});
		run.on("close", (code) => resolve({ code: code ?? -1, out, err }));
	});
}

const bodyOf = (r: Received | undefined) => {
	try {
		return JSON.parse(r?.body ?? "") as Record<string, unknown>;
	} catch {
		return {};
	}
};
const locsOf = (xml: string): string[] | null => {
	const text = xml.replace(/<!--[\s\S]*?-->/g, "");
	if (/<!\[CDATA\[|<!DOCTYPE|<!ENTITY/i.test(text)) return null;
	const elements = text.match(/<(?:[^\s<>/!?:]+:)?loc(?=[\s/>])/gi) ?? [];
	const exact = [...text.matchAll(/<loc>([^<>&\s]+)<\/loc>/g)].map(
		([, loc]) => loc ?? "",
	);
	return elements.length === exact.length ? exact : null;
};
const elementsOf = (xml: string, name: string) =>
	(
		xml
			.replace(/<!--[\s\S]*?-->/g, "")
			.match(new RegExp(`<(?:[^\\s<>/!?:]+:)?${name}(?=[\\s/>])`, "gi")) ?? []
	).length;
const mediaType = (type: string | null) =>
	(type ?? "").split(";")[0]?.trim().toLowerCase();

let worker: BuiltWorker | undefined;
let relay: { server: Server; origin: string } | undefined;

try {
	const bundle = readBundleFile();
	worker = await startBuiltWorker(port, {
		bindings: { APP_ENV: "production", LOCAL_TODAY: bundle.window.end },
		https: true,
	});
	await loadInto(worker, bundle);
	const app = worker;

	// Local HTTP relay forwarding to the HTTPS production-mode built Worker.
	relay = await listen(async (request, response) => {
		const path = request.url ?? "/";
		const answer = await app.send(path, {
			headers: { "Accept-Encoding": "identity" },
		});
		const headers: Record<string, string> = {
			"Content-Type": answer.headers.get("content-type") ?? "",
		};
		const robotsTag = answer.headers.get("x-robots-tag");
		if (robotsTag) headers["X-Robots-Tag"] = robotsTag;
		response.writeHead(answer.status, headers);
		response.end(Buffer.from(await answer.arrayBuffer()));
	});
	const SITE = relay.origin;
	const API = indexNow.origin;

	// ---- 1. The key file ----
	expect(
		/^[0-9a-f]{32}$/.test(INDEXNOW_KEY),
		`the key is 32 lowercase hexadecimal characters (${INDEXNOW_KEY.length})`,
	);
	const keyFile = await app.send(KEY_PATH, {
		headers: { "Accept-Encoding": "identity" },
	});
	const keyBytes = Buffer.from(await keyFile.arrayBuffer());
	expect(
		keyFile.status === 200 &&
			mediaType(keyFile.headers.get("content-type")) === "text/plain" &&
			keyBytes.equals(Buffer.from(INDEXNOW_KEY)),
		`/${INDEXNOW_KEY}.txt answers 200 text/plain with exactly the key's ${keyBytes.length} bytes`,
	);
	const inClient = readdirSync(`${root}dist/client`).filter((name) =>
		KEY_FILE.test(name),
	);
	const inPublic = readdirSync(`${root}public`).filter((name) =>
		KEY_FILE.test(name),
	);
	expect(
		inClient.join() === KEY_PATH.slice(1) &&
			inPublic.join() === KEY_PATH.slice(1) &&
			readFileSync(`${root}public${KEY_PATH}`).equals(
				Buffer.from(INDEXNOW_KEY),
			),
		"public/ and dist/client hold one key file each, named after the key, holding exactly it",
	);
	const naming = (readdirSync(`${root}dist`, { recursive: true }) as string[])
		.filter(
			(file) =>
				file !== `client${KEY_PATH}` &&
				/\.(html|xml|txt|js|mjs|json|css|map)$/.test(file),
		)
		.filter((file) =>
			readFileSync(`${root}dist/${file}`, "utf8").includes(INDEXNOW_KEY),
		);
	expect(naming.length === 0, "no other built file names the key");

	// ---- 2. Sitemap and robots ----
	const sitemapAnswer = await app.send("/sitemap.xml");
	const sitemap = await sitemapAnswer.text();
	const addresses = locsOf(sitemap) ?? [];
	expect(
		sitemapAnswer.status === 200 &&
			addresses.length === 4 + bundle.towns.length + bundle.items.length &&
			!sitemap.includes(INDEXNOW_KEY),
		`the sitemap answers ${addresses.length} addresses, the key file not among them`,
	);
	const urls = elementsOf(sitemap, "url");
	const locs = elementsOf(sitemap, "loc");
	expect(
		urls === addresses.length && locs === addresses.length,
		`every sitemap entry is written <loc>address</loc> (${urls} url and ${locs} loc elements)`,
	);
	const robots = await app.send("/robots.txt");
	expect(
		robots.status === 200 &&
			Buffer.from(await robots.arrayBuffer()).equals(
				readFileSync(`${root}public/robots.txt`),
			),
		"robots.txt is still public/robots.txt, byte for byte",
	);

	// ---- 3. Dry run and send ----
	for (const dryArgs of [[], ["--dry-run"]]) {
		const dry = await sender(dryArgs, { INDEXNOW_SITE: SITE });
		const drySent = received.splice(0);
		expect(
			dry.code === 0 &&
				drySent.length === 0 &&
				dry.out.includes(`Would POST ${addresses.length} addresses`) &&
				dry.out.includes(`"keyLocation":"${KEY_LOCATION}"`),
			`dry run (${dryArgs.join(" ") || "default"}) prints the body and posts nothing`,
		);
	}

	const full = await sender(["--send"], {
		INDEXNOW_SITE: SITE,
		INDEXNOW_API: API,
	});
	const sent = received.splice(0);
	const body = bodyOf(sent[0]);
	const urlList = (Array.isArray(body.urlList) ? body.urlList : []) as string[];
	expect(
		full.code === 0 && sent.length === 1,
		`the full send posts once and exits 0 (${sent.length} posts, exit ${full.code})`,
	);
	expect(
		sent[0]?.method === "POST" &&
			sent[0]?.path === "/indexnow" &&
			sent[0]?.type === "application/json; charset=utf-8" &&
			JSON.stringify(Object.keys(body)) ===
				JSON.stringify(["host", "key", "keyLocation", "urlList"]) &&
			body.host === HOST &&
			body.key === INDEXNOW_KEY &&
			body.keyLocation === KEY_LOCATION &&
			JSON.stringify(urlList) === JSON.stringify(addresses),
		`POST /indexnow sends host ${HOST}, key, keyLocation and all ${addresses.length} sitemap addresses in order`,
	);
	expect(
		full.out.includes("IndexNow answered 202") &&
			full.out.includes("stand-in accepted"),
		"the sender prints the status and the answer's body",
	);

	const firstTown = `/town/${slug(bundle.towns[0] as string)}`;
	const firstItem = `/item/${bundle.items[0]?.id}`;
	const some = await sender(["--send", "/", firstTown, "/", firstItem], {
		INDEXNOW_SITE: SITE,
		INDEXNOW_API: API,
	});
	const someSent = received.splice(0);
	expect(
		some.code === 0 &&
			someSent.length === 1 &&
			JSON.stringify(bodyOf(someSent[0]).urlList) ===
				JSON.stringify([
					`${ORIGIN}/`,
					`${ORIGIN}${firstTown}`,
					`${ORIGIN}${firstItem}`,
				]),
		"with paths it sends exactly those, once each",
	);

	// ---- 4. Refusals: off production, wrong hosts, bad key file, bad sitemap ----
	const REFUSALS = buildRefusals({
		site: SITE,
		api: API,
		fakeOrigin: fakeSite.origin,
		sitemap,
		firstTown,
	});

	for (const [what, args, env, planted, words] of REFUSALS) {
		if (planted) fake = planted;
		const asked = fakeAsked;
		const run = await sender(args, env);
		const posts = received.splice(0);
		const realEndpoint = what === "a local site with the real endpoint";
		expect(
			run.code !== 0 &&
				posts.length === 0 &&
				run.err.includes(words) &&
				run.err.includes("Nothing was sent.") &&
				(!realEndpoint || fakeAsked === asked),
			`refused, nothing sent: ${what}`,
		);
	}

	// Also verify refusal against the real built Worker when switched to preview stage.
	await app.configure({
		bindings: { APP_ENV: "preview", LOCAL_TODAY: bundle.window.end },
		https: true,
	});
	const previewSend = await sender(["--send"], {
		INDEXNOW_SITE: SITE,
		INDEXNOW_API: API,
	});
	const previewPosts = received.splice(0);
	expect(
		previewSend.code !== 0 &&
			previewPosts.length === 0 &&
			previewSend.err.includes("X-Robots-Tag: noindex") &&
			previewSend.err.includes("Nothing was sent."),
		"refused against preview-stage Worker carrying X-Robots-Tag: noindex",
	);

	expect(app.egress.length === 0, "the Worker sent no request anywhere");
	done();
} catch (error) {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
} finally {
	await worker?.stop();
	for (const server of [indexNow.server, fakeSite.server, relay?.server]) {
		server?.closeAllConnections();
		server?.close();
	}
}
