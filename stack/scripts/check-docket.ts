// `bun run check:docket`: the loader and every page of the docket (stack/README.md;
// no unit tests, Jesse 2026-10-09). The bundle is DOCKET_BUNDLE's file or the
// made-up fixture; what each page must show is worked out here, from the bundle.
import { type BuiltWorker, startBuiltWorker } from "./built-worker";
import {
	items,
	lists,
	noRawNames,
	quietReads,
	towns,
} from "./check-docket-pages";
import { dump, refusals } from "./check-docket-refusals";
import { interrupted, releases, shrinking } from "./check-docket-releases";
import { checks, load, read, readBundleFile, slug } from "./harness";
import { closeDatabases } from "./local-d1";

const { expect, must, done } = checks("check:docket");
const ctx = { expect, must };

let worker: BuiltWorker | undefined;
try {
	const bundle = readBundleFile();
	const during = bundle.window.end;
	worker = await startBuiltWorker(
		Number(process.env.STACK_DOCKET_PORT ?? 4311),
		{ bindings: { LOCAL_TODAY: during } },
	);
	const empty = await read(worker, "/");
	const health = await (await worker.send("/api/health")).json();
	expect(
		empty.status === 200 &&
			empty.main.includes("No items have been loaded yet.") &&
			JSON.stringify((health as { docket: unknown }).docket) === "null" &&
			(await read(worker, `/town/${slug(bundle.towns[0] as string)}`))
				.status === 404,
		"before a load, the front page says that there is nothing yet",
	);
	await refusals(worker, bundle, ctx);
	await worker.whileStopped(async () => {
		const state = (worker as BuiltWorker).state;
		const loaded = load(state, bundle);
		expect(loaded.ok, loaded.said.split("\n").at(-1) ?? "");
		const before = await dump(state);
		const again = load(state, bundle);
		const spaced = load(state, JSON.stringify(bundle, null, 3));
		expect(
			again.ok &&
				spaced.ok &&
				again.said.includes("nothing was written") &&
				spaced.said.includes("nothing was written") &&
				(await dump(state)) === before,
			"the same bundle again, however it is spaced, writes nothing",
		);
	});
	const after = (await (await worker.send("/api/health")).json()) as {
		docket: { items: number; generatedAt: string };
		signup: string;
	};
	expect(
		after.docket.items === bundle.items.length &&
			after.docket.generatedAt === bundle.generated_at &&
			after.signup === "closed",
		"/api/health states the release, and that sign-up is closed",
	);
	await lists(worker, bundle, during, ctx);
	await items(worker, bundle, during, ctx);
	await towns(worker, bundle, ctx);
	await noRawNames(worker, bundle, ctx);
	await quietReads(worker, bundle, ctx);

	const late = "2099-01-01";
	await worker.configure({ bindings: { LOCAL_TODAY: late } });
	const none = await read(worker, "/?upcoming=1");
	const label = "Date has passed; outcome not collected yet";
	const was = bundle.items.find(({ status }) => status === "upcoming");
	expect(
		none.entries.length === 0 &&
			none.main.includes("No items match.") &&
			was !== undefined &&
			(await read(worker, `/item/${was.id}`)).main.includes(label),
		"once its date has passed, nothing is upcoming, and an item says that its outcome is not collected",
	);
	await worker.configure({ bindings: { LOCAL_TODAY: during } });

	await releases(worker, bundle, during, ctx);
	await shrinking(worker, bundle, ctx);
	await interrupted(worker, bundle, ctx);
	expect(worker.egress.length === 0, "the Worker sent no request anywhere");
	done();
} catch (error) {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
} finally {
	await closeDatabases();
	await worker?.stop();
}
