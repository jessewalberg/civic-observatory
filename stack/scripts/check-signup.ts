// `bun run check:signup`: the sign-up, the paid intent and the removal
// (stack/README.md, "Sign-up"; no unit tests, Jesse 2026-10-09). The built Worker
// in workerd as a stage runs it, in Chromium and over HTTP. Emails are at
// example.com, callers are documentation addresses (RFC 5737, 3849).
import type { Browser } from "@playwright/test";
import { type BuiltWorker, startBuiltWorker } from "./built-worker";
import { closed, inTheBrowser, twoTabs } from "./check-signup-browser";
import { createSignupContext, STAGE } from "./check-signup-context";
import { limits, membership, own } from "./check-signup-limits";
import {
	closedRow,
	emailDomains,
	honeypot,
	hostile,
	nothingKept,
	report,
} from "./check-signup-security";
import { checks, launch, loadInto, readBundleFile } from "./harness";

const { expect, must, done } = checks("check:signup");

let worker: BuiltWorker | undefined;
let browser: Browser | undefined;
try {
	const bundle = readBundleFile();
	worker = await startBuiltWorker(
		Number(process.env.STACK_SIGNUP_PORT ?? 4312),
		{ bindings: STAGE },
	);
	await loadInto(worker, bundle);
	browser = await launch();
	const ctx = createSignupContext(worker, browser, { expect, must });
	await closed(ctx);
	await ctx.open(1);
	await inTheBrowser(ctx, bundle.towns);
	await emailDomains(ctx);
	await twoTabs(ctx);
	await limits(ctx);
	await own(ctx);
	await membership(ctx);
	await hostile(ctx);
	await honeypot(ctx);
	await closedRow(ctx);
	await report(ctx);
	await nothingKept(ctx);
	done();
} catch (error) {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
} finally {
	await browser?.close();
	await worker?.stop();
}
