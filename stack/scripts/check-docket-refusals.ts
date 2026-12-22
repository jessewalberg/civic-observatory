import type { BuiltWorker } from "./built-worker";
import { type BundleFile, type BundleItem, load } from "./harness";
import { openDatabase } from "./local-d1";

export interface DocketChecks {
	expect: (condition: boolean, message: string) => void;
	must: (condition: boolean, message: string) => void;
}

export const TABLES = [
	"releases",
	"towns",
	"boards",
	"meetings",
	"items",
	"withdrawn_items",
];

/** Everything the loader writes, as one string. */
export async function dump(state: string): Promise<string> {
	const database = await openDatabase(state);
	try {
		const tables = [];
		for (const table of TABLES)
			tables.push(await database.rows(`SELECT * FROM ${table} ORDER BY 1, 2`));
		return JSON.stringify(tables);
	} finally {
		await database.close();
	}
}

type Change = (bundle: BundleFile) => void;
const first = (bundle: BundleFile) => bundle.items[0] as BundleItem;
export const meetingIdOf = (item: BundleItem) => item.id.replace(/-\d+$/, "");
export const meetingOf = (bundle: BundleFile, item: BundleItem) =>
	bundle.meetings.find(
		({ id }) => id === meetingIdOf(item),
	) as BundleFile["meetings"][number];

/** Drops an item and keeps its meeting's count true. */
export function drop(bundle: BundleFile, id: string) {
	const item = bundle.items.find((one) => one.id === id) as BundleItem;
	meetingOf(bundle, item).item_count -= 1;
	bundle.items = bundle.items.filter((one) => one.id !== id);
}

const REFUSED: [string, RegExp, Change][] = [
	[
		"another schema",
		/schema_version is "docket-v2"/,
		(b) => {
			b.schema_version = "docket-v2";
		},
	],
	[
		"no schema",
		/schema_version is missing/,
		(b) => {
			delete (b as Partial<BundleFile>).schema_version;
		},
	],
	[
		"a raw applicant field",
		/applicant is a raw name field/,
		(b) => {
			first(b).applicant = "A Person";
		},
	],
	[
		"a raw owner field",
		/owner is a raw name field/,
		(b) => {
			first(b).owner = "A Person";
		},
	],
	[
		"a raw name field, deep inside",
		/address_source\.name is a raw name field/,
		(b) => {
			first(b).address_source = {
				url: "https://a.example/x",
				label: "x",
				text: "x",
				ocr: false,
				name: "A Person",
			};
		},
	],
	[
		"a raw name field in capitals",
		/Owner is a raw name field/,
		(b) => {
			(b.meetings[0] as Record<string, unknown>).Owner = "A Person";
		},
	],
	[
		"a field it does not know",
		/applicant_type is not a field of docket-v1/,
		(b) => {
			first(b).applicant_type = "individual";
		},
	],
	[
		"a missing field",
		/items\[0\]\.outcome is missing/,
		(b) => {
			delete (first(b) as Partial<BundleItem>).outcome;
		},
	],
	[
		"a kind that does not exist",
		/items\[0\]\.kind is not acceptable/,
		(b) => {
			first(b).kind = "rumor";
		},
	],
	[
		"a status that does not exist",
		/items\[0\]\.status is not acceptable/,
		(b) => {
			first(b).status = "maybe";
		},
	],
	[
		"a duplicate item",
		/items\[\d+\] is a duplicate/,
		(b) => {
			b.items.push({ ...first(b) });
		},
	],
	[
		"a duplicate meeting",
		/meetings\[\d+\] is a duplicate/,
		(b) => {
			b.meetings.push({ ...(b.meetings[0] as BundleFile["meetings"][number]) });
		},
	],
	[
		"a duplicate town",
		/towns is a duplicate/,
		(b) => {
			b.towns.push(b.towns[0] as string);
		},
	],
	[
		"two towns at one address",
		/a town's address is a duplicate/,
		(b) => {
			b.towns.push(`${b.towns[0]}!`);
		},
	],
	[
		"a duplicate source",
		/sources\[\d+\] is a duplicate/,
		(b) => {
			b.sources.push({ ...(b.sources[0] as BundleFile["sources"][number]) });
		},
	],
	[
		"a duplicate board",
		/boards\[\d+\] is a duplicate/,
		(b) => {
			const boards = b.sources[0]?.boards;
			if (boards?.[0]) boards.push({ ...boards[0] });
		},
	],
	[
		"a meeting, with its items, of a board its town does not list",
		/^- \S+: "A Board Nobody Lists" is not one of .+'s boards$/m,
		(b) => {
			const item = first(b);
			const id = meetingIdOf(item);
			meetingOf(b, item).board = "A Board Nobody Lists";
			for (const one of b.items)
				if (meetingIdOf(one) === id) one.board = "A Board Nobody Lists";
		},
	],
	[
		"a meeting without items of a board its town does not list",
		/is not one of .+'s boards/,
		(b) => {
			const quiet = b.meetings.find(({ item_count }) => item_count === 0);
			if (quiet) quiet.board = `${quiet.board}s`;
		},
	],
	[
		"a board that only another town lists",
		/is not one of .+'s boards/,
		(b) => {
			const item = first(b);
			const source = b.sources.find(({ town }) => town === item.town);
			const other = b.sources.find(({ town }) => town !== item.town);
			if (!source || !other) return;
			source.boards = source.boards.filter(({ board }) => board !== item.board);
			other.boards.push({ ...other.boards[0], board: item.board } as {
				board: string;
				status: string;
			});
		},
	],
	[
		"a board whose capitals differ",
		/is not one of .+'s boards/,
		(b) => {
			const item = first(b);
			for (const source of b.sources)
				if (source.town === item.town)
					for (const board of source.boards)
						board.board = board.board.toUpperCase();
		},
	],
	[
		"an item of an unknown town",
		/unknown town Atlantis/,
		(b) => {
			first(b).town = "Atlantis";
		},
	],
	[
		"an item of an unknown meeting",
		/unknown meeting for/,
		(b) => {
			first(b).id = "no-such-meeting-2026-01-01-01";
		},
	],
	[
		"a meeting of an unknown town",
		/meetings\[0\]: unknown town Atlantis/,
		(b) => {
			(b.meetings[0] as BundleFile["meetings"][number]).town = "Atlantis";
		},
	],
	[
		"a source of an unknown town",
		/sources\[0\]: unknown town Atlantis/,
		(b) => {
			(b.sources[0] as BundleFile["sources"][number]).town = "Atlantis";
		},
	],
	[
		"a town without a source",
		/has no source/,
		(b) => {
			b.sources.pop();
		},
	],
	[
		"an item whose board is not its meeting's",
		/items\[0\]\.board is not its meeting's/,
		(b) => {
			first(b).board = "Another Board";
		},
	],
	[
		"an item whose date is not its meeting's",
		/items\[0\]\.meeting_date is not its meeting's/,
		(b) => {
			first(b).meeting_date =
				b.window.start === first(b).meeting_date
					? b.window.end
					: b.window.start;
		},
	],
	[
		"a meeting that counts other items",
		/says \d+ items and has \d+/,
		(b) => {
			meetingOf(b, first(b)).item_count += 1;
		},
	],
	[
		"no source link",
		/items\[0\] has no link to its source document/,
		(b) => {
			(first(b) as Record<string, unknown>).source_url = null;
		},
	],
	[
		"a source link that is a script",
		/items\[0\] has no link to its source document/,
		(b) => {
			first(b).source_url = "javascript:alert(1)";
		},
	],
	[
		"a source link that is not https",
		/items\[0\] has no link to its source document/,
		(b) => {
			first(b).source_url = "http://a.example/x.pdf";
		},
	],
	[
		"no quote",
		/items\[0\] has no quote/,
		(b) => {
			first(b).outcome_source_text = "";
		},
	],
	[
		"a quote of spaces",
		/items\[0\] has no quote/,
		(b) => {
			first(b).outcome_source_text = "  ";
		},
	],
	[
		"a date before the window",
		/2001-01-01 is outside the window/,
		(b) => {
			const item = first(b);
			meetingOf(b, item).meeting_date = "2001-01-01";
			item.meeting_date = "2001-01-01";
		},
	],
	[
		"a date after the window",
		/2099-01-01 is outside the window/,
		(b) => {
			const item = first(b);
			meetingOf(b, item).meeting_date = "2099-01-01";
			item.meeting_date = "2099-01-01";
		},
	],
	[
		"a date that is not one",
		/meeting_date is not acceptable/,
		(b) => {
			first(b).meeting_date = "2026-02-30";
		},
	],
	[
		"a window out of order",
		/window is not in order/,
		(b) => {
			b.window.end = "2001-01-01";
		},
	],
	[
		"an id that is not one",
		/items\[0\]\.id is not acceptable/,
		(b) => {
			first(b).id = "../../etc";
		},
	],
	[
		"no items",
		/items is not a list, or is empty/,
		(b) => {
			b.items = [];
		},
	],
];

export async function refusals(
	worker: BuiltWorker,
	bundle: BundleFile,
	{ expect }: DocketChecks,
) {
	await worker.whileStopped(async () => {
		const before = await dump(worker.state);
		for (const [what, why, change] of REFUSED) {
			const changed = structuredClone(bundle);
			change(changed);
			const result = load(worker.state, changed);
			expect(
				!result.ok &&
					result.said.startsWith("Refused, and nothing was written:") &&
					why.test(result.said),
				`the loader refuses ${what}`,
			);
		}
		for (const [what, text] of [
			["something that is not JSON", "{"],
			["a list", "[]"],
		] as const)
			expect(!load(worker.state, text).ok, `the loader refuses ${what}`);
		expect(
			(await dump(worker.state)) === before,
			`D1 is as it was after ${REFUSED.length + 2} refusals`,
		);
	});
}
