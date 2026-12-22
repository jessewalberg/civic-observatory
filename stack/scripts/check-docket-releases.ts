import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import type { BuiltWorker } from "./built-worker";
import { follow, items, towns } from "./check-docket-pages";
import {
	type DocketChecks,
	drop,
	dump,
	meetingIdOf,
	meetingOf,
	TABLES,
} from "./check-docket-refusals";
import {
	CURRENT,
	loadStatements,
	readBundle,
	readCurrent,
} from "./docket-bundle";
import {
	type BundleFile,
	type BundleItem,
	load,
	newestFirst,
	read,
	root,
	tidy,
} from "./harness";
import { openDatabase, type Statement } from "./local-d1";

function buildNextRelease(bundle: BundleFile) {
	const uses = new Map<string, number>();
	for (const { outcome_source_text: quote } of bundle.items)
		uses.set(quote, (uses.get(quote) ?? 0) + 1);
	const single = bundle.items.filter(
		({ outcome_source_text: quote, outcome, request }) =>
			uses.get(quote) === 1 &&
			!`${outcome} ${request}`.includes(quote) &&
			!bundle.items.some(
				(other) =>
					other.outcome_source_text !== quote &&
					other.outcome_source_text.includes(quote),
			),
	);
	const [gone, alsoGone, changed] = [
		single[0],
		single[Math.floor(single.length / 2)],
		single.at(-1),
	] as [BundleItem, BundleItem, BundleItem];
	const next = structuredClone(bundle);
	next.generated_at = "2030-01-02T03:04:05Z";
	drop(next, gone.id);
	drop(next, alsoGone.id);
	const edited = next.items.find(({ id }) => id === changed.id) as BundleItem;
	edited.outcome_source_text = "A corrected quote of the check's own.";
	edited.status_label = "Corrected label";
	const added = {
		...edited,
		id: `${meetingIdOf(edited)}-98`,
		outcome_source_text: "An added quote of the check's own.",
	};
	next.items.push(added);
	meetingOf(next, added).item_count += 1;
	return { next, gone, alsoGone, changed, edited, added };
}

export async function releases(
	worker: BuiltWorker,
	bundle: BundleFile,
	today: string,
	checks: DocketChecks,
) {
	const { expect } = checks;
	const { next, gone, alsoGone, changed, edited, added } =
		buildNextRelease(bundle);
	const before = Date.now();
	const loaded = await worker.whileStopped(() => load(worker.state, next));
	expect(
		loaded.ok && loaded.said.includes("2 withdrawn now"),
		"a release that drops two items, changes one and adds one loads",
	);
	const stored = JSON.stringify(
		await Promise.all(
			TABLES.map((table) => worker.sql(`SELECT * FROM ${table}`)),
		),
	);
	const day = new Intl.DateTimeFormat("en-US", {
		month: "long",
		day: "numeric",
		year: "numeric",
		timeZone: "America/New_York",
	}).format(new Date(before));
	for (const item of [gone, alsoGone]) {
		const page = await read(worker, `/item/${item.id}`);
		expect(
			page.status === 410 &&
				page.main.includes("This item was withdrawn") &&
				page.main.includes(`withdrawn from the docket on ${day}`) &&
				page.main.includes(item.board) &&
				page.main.includes(item.town) &&
				page.headers.get("cache-control") ===
					"public, max-age=0, must-revalidate, no-transform" &&
				page.meta.get("robots") === "noindex",
			`a dropped item's page answers 410 and says it was withdrawn on ${day}`,
		);
		expect(
			!page.html.includes(item.outcome_source_text.slice(0, 30)) &&
				!page.html.includes(item.request) &&
				!stored.includes(JSON.stringify(item.outcome_source_text).slice(1, -1)),
			"its content is in neither the page nor D1",
		);
	}
	const corrected = await read(worker, `/item/${changed.id}`);
	expect(
		corrected.status === 200 &&
			corrected.quotes[0] === edited.outcome_source_text &&
			corrected.main.includes("Corrected label") &&
			!corrected.main.includes(tidy(changed.outcome_source_text)),
		"a changed item shows what it says now, at the same address",
	);
	expect(
		(await read(worker, `/item/${added.id}`)).quotes[0] ===
			added.outcome_source_text,
		"an added item has its page",
	);
	const { entries } = await follow(worker, "/", checks);
	expect(
		entries.join(" ") ===
			[...next.items]
				.sort(newestFirst)
				.map(({ id }) => `/item/${id}`)
				.join(" "),
		"the list shows exactly the new release's items",
	);
	await towns(worker, next, checks);
	await items(worker, next, today, checks);

	const back = await worker.whileStopped(() => load(worker.state, bundle));
	expect(
		back.ok && back.said.includes("1 withdrawn now"),
		"a release that brings both back and drops the added one loads",
	);
	expect(
		(await read(worker, `/item/${gone.id}`)).status === 200 &&
			(await read(worker, `/item/${alsoGone.id}`)).status === 200 &&
			(await read(worker, `/item/${added.id}`)).status === 410,
		"an id that comes back is an item again, and the dropped one is withdrawn",
	);
}

export async function shrinking(
	worker: BuiltWorker,
	bundle: BundleFile,
	{ expect }: DocketChecks,
) {
	const small = structuredClone(bundle);
	const least = Math.ceil(0.8 * bundle.items.length);
	while (small.items.length >= least)
		drop(small, (small.items.at(-1) as BundleItem).id);
	await worker.whileStopped(async () => {
		const before = await dump(worker.state);
		const refused = load(worker.state, small);
		expect(
			!refused.ok &&
				/fewer than 80% of the current release's/.test(refused.said) &&
				(await dump(worker.state)) === before,
			`${small.items.length} items after ${bundle.items.length} are refused, and D1 is as it was`,
		);
		expect(
			!load(worker.state, small, "--shrink", "  ").ok &&
				(await dump(worker.state)) === before,
			"an empty --shrink says nothing, and is refused",
		);
		const enough = structuredClone(bundle);
		while (enough.items.length > least)
			drop(enough, (enough.items.at(-1) as BundleItem).id);
		expect(
			load(worker.state, enough).ok && load(worker.state, bundle).ok,
			`${least} of ${bundle.items.length} items, 80%, are enough`,
		);
		const said = load(worker.state, small, "--shrink", "a check of the loader");
		const database = await openDatabase(worker.state);
		const [row] = await database.rows(
			"SELECT shrink_reason, item_count FROM releases ORDER BY seq DESC LIMIT 1",
		);
		await database.close();
		expect(
			said.ok &&
				row?.shrink_reason === "a check of the loader" &&
				row.item_count === small.items.length,
			"--shrink with a reason loads it, and the reason is stored",
		);
		if (!load(worker.state, bundle).ok) throw new Error("cannot load again");
	});
}

async function interruptedWrongStatements(
	state: string,
	next: BundleFile,
	old: string,
	{ expect, must }: DocketChecks,
) {
	const database = await openDatabase(state);
	const current = readCurrent((await database.batch([CURRENT]))[0]?.rows);
	const good = loadStatements(
		readBundle(next),
		current,
		undefined,
		new Date().toISOString(),
	);
	const fails = async (statements: Statement[]) => {
		try {
			await database.batch(statements);
			return false;
		} catch {
			return true;
		}
	};
	const lost = good.filter(
		([sql], at) =>
			!(
				sql.startsWith("INSERT INTO items") &&
				good[at + 1]?.[0].startsWith("DELETE FROM withdrawn")
			),
	);
	expect(
		lost.length === good.length - 1 && (await fails(lost)),
		"a load that lost a part of its items fails",
	);
	for (const at of [1, 4, Math.floor(good.length / 2), good.length - 1])
		must(
			await fails([
				...good.slice(0, at),
				["SELECT no_such_column FROM items", []],
				...good.slice(at),
			]),
			`a load that fails at statement ${at}`,
		);
	await database.close();
	expect(
		(await dump(state)) === old,
		"after loads that failed at five different statements, the old release is whole",
	);
}

async function interruptedProcessKills(
	state: string,
	bundle: BundleFile,
	next: BundleFile,
	old: string,
	oldItems: string,
	{ expect, must }: DocketChecks,
) {
	const file = `${root}${state}/next.json`;
	writeFileSync(file, JSON.stringify(next));
	let kept = 0;
	let finished = 0;
	for (const delay of [0, 0, 2, 4, 6, 8, 10, 13, 16, 20, 25, 30, 40, 60]) {
		await new Promise<void>((resolve, reject) => {
			const child = spawn(
				process.execPath,
				["scripts/load-docket.ts", file, "--state", state],
				{ cwd: root, detached: true, stdio: ["ignore", "pipe", "inherit"] },
			);
			let seen = false;
			child.stdout.on("data", (chunk: Buffer) => {
				if (seen || !chunk.toString().includes("Loading")) return;
				seen = true;
				setTimeout(() => {
					try {
						process.kill(-(child.pid as number), "SIGKILL");
					} catch {
						// It had ended.
					}
				}, delay);
			});
			child.on("error", reject);
			child.on("close", () =>
				seen ? resolve() : reject(new Error("the load never started")),
			);
		});
		const after = await dump(state);
		if (after === old) kept += 1;
		else {
			const [, , , , rows] = JSON.parse(after) as { outcome: string }[][];
			must(
				rows?.length === next.items.length &&
					rows.every(({ outcome }) => outcome.endsWith(" Again.")),
				`a load killed after ${delay} ms left neither the old release nor the new one`,
			);
			finished += 1;
			if (!load(state, bundle).ok) throw new Error("cannot load again");
			const reset = await dump(state);
			must(
				JSON.stringify(JSON.parse(reset)[4]) === oldItems,
				"the old content is back",
			);
			break;
		}
	}
	expect(
		kept > 0,
		`of ${kept + finished} loads killed while they ran, ${kept} left the old release whole and ${finished} the new one; none left anything else`,
	);
}

async function interruptedConcurrentLoads(
	state: string,
	bundle: BundleFile,
	next: BundleFile,
	{ expect }: DocketChecks,
) {
	const one = await openDatabase(state);
	const base = readCurrent((await one.batch([CURRENT]))[0]?.rows);
	const [winner, loser] = [
		next,
		{ ...next, generated_at: "2032-01-01T00:00:00Z" },
	].map((version) =>
		loadStatements(
			readBundle(version),
			base,
			undefined,
			new Date().toISOString(),
		),
	) as [Statement[], Statement[]];
	await one.batch(winner);
	let refused = false;
	try {
		await one.batch(loser);
	} catch {
		refused = true;
	}
	const [row] = await one.rows(
		"SELECT generated_at FROM releases ORDER BY seq DESC LIMIT 1",
	);
	await one.close();
	expect(
		refused && row?.generated_at === next.generated_at,
		"of two loads that started from the same release, the second fails whole",
	);
	if (!load(state, bundle).ok) throw new Error("cannot load again");
}

export async function interrupted(
	worker: BuiltWorker,
	bundle: BundleFile,
	checks: DocketChecks,
) {
	await worker.whileStopped(async () => {
		const next = structuredClone(bundle);
		next.generated_at = "2031-01-01T00:00:00Z";
		for (const item of next.items) item.outcome = `${item.outcome} Again.`;
		const old = await dump(worker.state);
		const oldItems = JSON.stringify(JSON.parse(old)[4]);
		await interruptedWrongStatements(worker.state, next, old, checks);
		await interruptedProcessKills(
			worker.state,
			bundle,
			next,
			old,
			oldItems,
			checks,
		);
		await interruptedConcurrentLoads(worker.state, bundle, next, checks);
	});
}
