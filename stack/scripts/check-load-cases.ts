import {
	type Account,
	APPROVED,
	COMMIT,
	changed,
	countsOf,
	DATABASE,
	type LoadHarness,
} from "./check-load-cloud";
import { loadStatements, readBundle } from "./docket-bundle";
import type { BundleFile } from "./harness";

export interface LoadChecks {
	expect: (condition: boolean, message: string) => void;
	must: (condition: boolean, message: string) => void;
}

const LOSE_A_BOARD =
	"DELETE FROM boards WHERE position = 0 AND town_slug = (SELECT max(town_slug) FROM boards)";

export async function refusedFirst(
	h: LoadHarness,
	{ expect, must }: LoadChecks,
	bundle: BundleFile,
) {
	const raw = structuredClone(bundle);
	(raw.items[0] as Record<string, unknown>).owner = "a person";
	const cases: [string, string, string[], RegExp][] = [
		[
			"an unknown stage",
			"load-docket",
			[h.fileOf(bundle), "--stage", "staging"],
			/--stage is preview or production/,
		],
		[
			"production without the approval",
			"load-docket",
			[h.fileOf(bundle), "--stage", "production"],
			/^Stage: production\nProduction is refused without --production-approved/,
		],
		[
			"production with a short commit",
			"load-docket",
			[
				h.fileOf(bundle),
				"--stage",
				"production",
				"--production-approved",
				COMMIT.slice(0, 12),
			],
			/Production is refused without/,
		],
		[
			"an approval for the preview",
			"load-docket",
			[h.fileOf(bundle), "--stage", "preview", "--production-approved", COMMIT],
			/--production-approved is production's/,
		],
		[
			"a folder and a stage",
			"load-docket",
			[h.fileOf(bundle), "--stage", "preview", "--state", ".wrangler/state"],
			/--state is the local database's/,
		],
		[
			"a raw name field",
			"load-docket",
			[h.fileOf(raw), "--stage", "preview"],
			/Refused, and nothing was written:[\s\S]*raw name field/,
		],
		[
			"half a file",
			"load-docket",
			[h.fileOf(JSON.stringify(bundle).slice(0, 5_000)), "--stage", "preview"],
			/not a JSON object/,
		],
		[
			"a reason that is none",
			"load-docket",
			[h.fileOf(bundle), "--stage", "preview", "--shrink", "x"],
			/--shrink needs a reason/,
		],
		["no file", "load-docket", ["--stage", "preview"], /Use: bun run load/],
		[
			"the switch of production without the approval",
			"signup-switch",
			["open", "--stage", "production"],
			/Production is refused without/,
		],
		[
			"a switch to nothing",
			"signup-switch",
			["ajar", "--stage", "preview"],
			/Use: bun run signup open\|closed/,
		],
		[
			"the report of production without the approval",
			"report-docket",
			["--stage", "production"],
			/Production is refused without/,
		],
	];
	for (const [what, script, args, says] of cases) {
		h.state.requests = [];
		const { ok, said } = await h.run(script, args);
		must(
			!ok && says.test(said) && h.state.requests.length === 0,
			`${what} is refused before any call: ${said} (${h.state.requests.join(", ")})`,
		);
	}
	expect(
		(await h.control()).length === 0,
		`${cases.length} refused before any call: ${cases.map(([what]) => what).join("; ")}`,
	);
}

const WRONG_DB_OWN = { type: "d1", name: "DB", id: DATABASE };
const WRONG_DB_ENV = { type: "plain_text", name: "APP_ENV", text: "preview" };
const WRONG_DB_CASES: [string, Account, RegExp, string[]?][] = [
	[
		"no such Worker",
		{ noWorker: true },
		/there is no Worker civic-docket-preview/,
	],
	[
		"a Worker of another stage",
		{ appEnv: "production" },
		/is not stage preview/,
	],
	[
		"a Worker that is no stage",
		{ bindings: [WRONG_DB_OWN] },
		/is not stage preview/,
	],
	[
		"a Worker without a database",
		{ bindings: [WRONG_DB_ENV] },
		/not bound to one database, as DB/,
	],
	[
		"a database bound by another name",
		{ bindings: [WRONG_DB_ENV, { ...WRONG_DB_OWN, name: "OTHER" }] },
		/not bound to one database, as DB/,
	],
	[
		"two databases",
		{
			bindings: [
				WRONG_DB_ENV,
				WRONG_DB_OWN,
				{ ...WRONG_DB_OWN, name: "OTHER" },
			],
		},
		/not bound to one database, as DB/,
	],
	[
		"another app's database",
		{ name: "somebody-else-Database-preview-abcdefgh23456789" },
		/is not this app's of preview/,
	],
	[
		"this app's database of the other stage",
		{ name: "civic-docket-Database-production-abcdefgh23456789" },
		/is not this app's of preview/,
	],
	[
		"a name that only begins like it",
		{ name: "civic-docket-Database-preview-abcdefgh23456789-copy" },
		/is not this app's of preview/,
	],
	[
		"a database that is another one",
		{ uuid: "eeeeeeee-1111-4222-8333-eeeeeeeeeeee" },
		/is not this app's of preview/,
	],
	["two accounts", { twoAccounts: true }, /must reach exactly one account/],
	[
		"production at another commit than the approved one",
		{ release: "d".repeat(40) },
		/is not at the approved commit c0c0c0c0c0c0/,
		APPROVED,
	],
];

export async function wrongDatabase(
	h: LoadHarness,
	{ expect, must }: LoadChecks,
	bundle: BundleFile,
) {
	for (const [what, is, says, args] of WRONG_DB_CASES) {
		h.state.account = is;
		for (const [script, rest] of [
			["load-docket", [h.fileOf(bundle)]],
			["report-docket", []],
			["signup-switch", ["open"]],
		] as const) {
			const { ok, said } = await h.run(script, [
				...rest,
				...(args ?? ["--stage", "preview"]),
			]);
			must(!ok && says.test(said), `${what}, ${script}: ${said}`);
		}
	}
	h.state.account = {};
	const other = await h.run(
		"load-docket",
		[h.fileOf(bundle), "--stage", "preview"],
		{ CLOUDFLARE_API_TOKEN: "another" },
	);
	must(
		!other.ok &&
			other.said.includes(
				"Which account the token reaches: HTTP 403, error 10000: the token is not allowed this, or is not valid",
			) &&
			!/Authentication error/.test(other.said),
		other.said,
	);
	expect(
		(await h.control()).length === 0,
		`${WRONG_DB_CASES.length} databases that are not this app's of the stage are refused by the load, the report and the switch, and asked nothing`,
	);
	await h.sql("ALTER TABLE withdrawn_items RENAME TO other_items");
	const { ok, said } = await h.load(bundle);
	await h.sql("ALTER TABLE other_items RENAME TO withdrawn_items");
	const asked = await h.control();
	expect(
		!ok &&
			/does not have this app's tables/.test(said) &&
			asked.every((one) => !one.load),
		"a database without this app's tables is refused, and nothing is written",
	);
}

export async function loading(
	h: LoadHarness,
	{ expect, must }: LoadChecks,
	bundle: BundleFile,
) {
	const before = await h.dump();
	const first = await h.load(bundle);
	const asked = await h.control();
	const counts = countsOf(bundle);
	expect(
		first.ok &&
			first.said.startsWith("Stage: preview\n") &&
			first.said.includes(`Release 1: ${counts}; 0 withdrawn now; `),
		`the load: ${first.said.split("\n").join(" | ")}`,
	);
	const batches = asked.filter((one) => one.load);
	expect(
		batches.length === 1 &&
			batches[0]?.statements ===
				loadStatements(readBundle(bundle), null, undefined, "").length &&
			asked.every(({ binding }) => binding === "DB"),
		`it reaches the database as one request of ${batches[0]?.statements} statements, through one binding (${asked.length} requests in all)`,
	);
	const loaded = await h.dump();
	must(loaded !== before, "something was stored");
	const again = await h.load(bundle);
	expect(
		again.ok &&
			again.said.includes(
				`Release 1 is this file already (${counts}); nothing was written.`,
			) &&
			(await h.dump()) === loaded &&
			(await h.control()).every((one) => !one.load),
		`the same file again counts what is there and writes nothing: ${again.said.split("\n").at(-1)}`,
	);
	const fewer = structuredClone(bundle);
	fewer.items = fewer.items.slice(0, Math.floor(fewer.items.length / 2));
	for (const meeting of fewer.meetings)
		meeting.item_count = fewer.items.filter(
			({ id }) => id.replace(/-\d+$/, "") === meeting.id,
		).length;
	const shrunk = await h.load(fewer);
	expect(
		!shrunk.ok &&
			/fewer than 80%/.test(shrunk.said) &&
			(await h.dump()) === loaded,
		"half of the items without a reason are refused, and nothing is written",
	);
	h.state.account = {
		name: "civic-docket-Database-production-abcdefgh23456789",
	};
	const live = await h.run("load-docket", [h.fileOf(bundle), ...APPROVED]);
	h.state.account = {};
	expect(
		live.ok &&
			live.said.startsWith("Stage: production\n") &&
			live.said.includes("is this file already"),
		"production with the approved commit, which is the deployed one, is loaded the same way",
	);
	await h.control();
}

function damagedCases(
	bundle: BundleFile,
): [string, "items" | "meetings" | "towns" | "boards", number, string][] {
	return [
		[
			"an item that is gone",
			"items",
			-1,
			"DELETE FROM items WHERE id = (SELECT max(id) FROM items)",
		],
		[
			"every item but one gone",
			"items",
			1 - bundle.items.length,
			"DELETE FROM items WHERE id <> (SELECT max(id) FROM items)",
		],
		[
			"an item too many",
			"items",
			1,
			"INSERT INTO items SELECT * FROM copy_of_one",
		],
		[
			"a meeting that is gone",
			"meetings",
			-1,
			"DELETE FROM meetings WHERE id = (SELECT max(id) FROM meetings WHERE id NOT IN (SELECT meeting_id FROM items))",
		],
		[
			"a town too many",
			"towns",
			1,
			"INSERT INTO towns SELECT 'one-too-many', 'One Too Many', platform, site FROM towns LIMIT 1",
		],
		["a board that is gone", "boards", -1, LOSE_A_BOARD],
	];
}

export async function damaged(
	h: LoadHarness,
	{ expect, must }: LoadChecks,
	bundle: BundleFile,
) {
	const says = (
		what: "items" | "meetings" | "towns" | "boards",
		by: number,
	) => {
		const [, n = ""] =
			new RegExp(`(\\d+) ${what}`).exec(countsOf(bundle)) ?? [];
		return `${Number(n) + by} ${what} of the file's ${n}`;
	};
	const cases = damagedCases(bundle);
	const tables = ["items", "meetings", "towns", "boards"];
	for (const table of tables)
		await h.sql(`CREATE TABLE kept_${table} AS SELECT * FROM ${table}`);
	await h.sql("CREATE TABLE copy_of_one AS SELECT * FROM items LIMIT 1");
	await h.sql("UPDATE copy_of_one SET id = 'one-too-many-01'");
	for (const [what, table, by, statement] of cases) {
		await h.sql(statement);
		const before = await h.dump();
		const { ok, said } = await h.load(bundle);
		must(
			!ok &&
				said.includes(
					"The stored release is damaged, and nothing was written: it names this file, and holds ",
				) &&
				said.includes(says(table, by)) &&
				!said.includes("is this file already") &&
				(await h.dump()) === before &&
				(await h.control()).every((one) => !one.load),
			`${what}: ${said}`,
		);
		for (const one of ["items", "meetings", "boards", "towns"])
			await h.sql(`DELETE FROM ${one}`);
		for (const one of ["towns", "boards", "meetings", "items"])
			await h.sql(`INSERT INTO ${one} SELECT * FROM kept_${one}`);
	}
	const again = await h.load(bundle);
	expect(
		again.ok &&
			again.said.includes(`is this file already (${countsOf(bundle)})`),
		`a stored release that is not the file is said to be damaged, with 1, and nothing is written: ${cases.map(([what]) => what).join("; ")}`,
	);
	for (const table of tables) await h.sql(`DROP TABLE kept_${table}`);
	await h.sql("DROP TABLE copy_of_one");
	await h.sql(
		`CREATE TRIGGER lost AFTER UPDATE OF loaded_count ON releases BEGIN ${LOSE_A_BOARD}; END`,
	);
	for (const [at, play] of [{}, { drop: true }].entries()) {
		await h.control(play);
		const { ok, said } = await h.load(changed(bundle, 2024 + at));
		await h.control();
		must(
			!ok &&
				said.includes(
					"The stored release is damaged: it names this file, and holds ",
				) &&
				said.includes(says("boards", -1)),
			`a release that is written damaged: ${said}`,
		);
	}
	await h.sql("DROP TRIGGER lost");
	must((await h.load(changed(bundle, 2026))).ok, "a whole load after it");
	must((await h.load(bundle)).ok, "and the old content again");
	expect(
		true,
		"a release that is damaged as it is written is said to be, answered or not; the next whole load puts it right",
	);
}
