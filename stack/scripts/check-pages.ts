// `bun run check:pages`: every kind of page over HTTP and in Chromium
// (stack/README.md; no unit tests, Jesse 2026-10-09). The built Worker in local
// workerd, with DOCKET_BUNDLE's file or the fixture. No cloud call.
import type { Browser } from "@playwright/test";
import { type BuiltWorker, startBuiltWorker } from "./built-worker";
import {
	inChromium,
	keyboard,
	withdrawnWhileKept,
	withoutScript,
} from "./check-pages-browser";
import {
	heads,
	kinds,
	otherAnswers,
	pagination,
	references,
} from "./check-pages-http";
import { broken, searchAndMeasurement } from "./check-pages-search";
import { checks, launch, loadInto, read, readBundleFile } from "./harness";

const { expect, must, done } = checks("check:pages");
const ctx = { expect, must };

let worker: BuiltWorker | undefined;
let browser: Browser | undefined;
try {
	const bundle = readBundleFile();
	worker = await startBuiltWorker(
		Number(process.env.STACK_PAGES_PORT ?? 4313),
		{
			bindings: { LOCAL_TODAY: bundle.window.end },
		},
	);
	await loadInto(worker, bundle);
	const paths = kinds(bundle);
	const documents = await heads(worker, paths, ctx);
	await pagination(worker, bundle, paths.town as string, ctx);
	await searchAndMeasurement(worker, bundle, paths, documents, ctx);
	await otherAnswers(worker, ctx);
	await references(worker, documents, ctx);
	browser = await launch();
	await inChromium(
		browser,
		worker,
		[
			...Object.values(paths),
			"/pricing",
			"/no-such-page",
			"/?page=999",
			"/?page=10001",
			"/item/no-such-item",
			"/town/no-such-town",
		],
		ctx,
	);
	await worker.sql("UPDATE settings SET signup_open = 1");
	const openHome = await read(worker, "/");
	expect(
		openHome.main.includes("when email alerts start") &&
			!openHome.main.includes("weekly") &&
			openHome.main.includes("instant alerts") &&
			openHome.main.includes("No email is sent now."),
		"/: open sign-up form says email starts with alerts (no promised cadence), instant-alert interest, and that no email is sent now",
	);
	await inChromium(browser, worker, ["/"], ctx);
	await worker.sql("UPDATE settings SET signup_open = 0");
	await withoutScript(browser, worker, bundle, paths, ctx);
	await keyboard(browser, worker, paths, ctx);
	await withdrawnWhileKept(browser, worker, bundle, ctx);
	await broken(worker, paths, ctx);
	expect(worker.egress.length === 0, "the Worker sent no request anywhere");
	done();
} catch (error) {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
} finally {
	await browser?.close();
	await worker?.stop();
}
