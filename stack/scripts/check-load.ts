// `bun run check:load`: the operator's scripts on a stage's database (docs/runbooks/
// release.md, section 6; no unit tests, Jesse 2026-10-09). Local only: stand-ins for
// Cloudflare's API, and in place of Cloudflare a local workerd that runs Wrangler's
// own proxy Worker, the file it uploads for a remote binding, in front of a D1. The
// scripts are the real ones, run as an operator runs them. What is not shown here is
// Cloudflare's edge preview and the database behind it.
import {
	damaged,
	loading,
	refusedFirst,
	wrongDatabase,
} from "./check-load-cases";
import {
	createLoadHarness,
	type LoadHarness,
	PRIVATE,
} from "./check-load-cloud";
import {
	interrupted,
	session,
	switchAndReport,
	wrongClock,
} from "./check-load-interrupted";
import { checks, readBundleFile } from "./harness";

const { expect, must, done } = checks("check:load");
const ctx = { expect, must };

let harness: LoadHarness | undefined;
try {
	harness = await createLoadHarness();
	const bundle = readBundleFile();
	await refusedFirst(harness, ctx, bundle);
	await wrongDatabase(harness, ctx, bundle);
	await loading(harness, ctx, bundle);
	await damaged(harness, ctx, bundle);
	await wrongClock(harness, ctx, bundle);
	await interrupted(harness, ctx, bundle);
	await switchAndReport(harness, ctx);
	await session(harness, ctx, bundle);
	const said = harness.everything.join("\n");
	expect(
		PRIVATE.every((value) => !said.includes(value)),
		`none of what ${harness.everything.length} runs printed holds the account, the database or the token`,
	);
	done();
} catch (error) {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
} finally {
	await harness?.stop();
}
