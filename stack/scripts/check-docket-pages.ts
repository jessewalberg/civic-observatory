import { ORIGIN } from "../src/lib/site";
import type { BuiltWorker } from "./built-worker";
import { type DocketChecks, TABLES } from "./check-docket-refusals";
import {
	type BundleFile,
	type BundleItem,
	type Document,
	newestFirst,
	read,
	slug,
	tidy,
} from "./harness";

const BOARDS = [
	"planning_zoning",
	"zba",
	"wetlands",
	"conservation",
	"council_selectmen",
];
const KINDS = ["application", "hearing", "decision", "discussion", "notice"];
const PAGE = 25;

/** Every page of a list, by "Older" alone; its items in order. */
export async function follow(
	worker: BuiltWorker,
	path: string,
	{ must }: DocketChecks,
) {
	const entries: string[] = [];
	const pages: Document[] = [];
	for (let next: string | undefined = path; next; ) {
		const page: Document = await read(worker, next);
		must(page.status === 200, `${next} answers ${page.status}`);
		pages.push(page);
		entries.push(...page.entries);
		next = undefined;
		const older: RegExpMatchArray | null = page.html.match(
			/<a href="([^"]+)" rel="next">/,
		);
		if (older?.[1]) next = older[1].replaceAll("&amp;", "&").split("#")[0];
		must(pages.length < 100, `${path} never ends`);
	}
	return { entries, pages };
}

function upcoming(item: BundleItem, today: string) {
	return item.meeting_date >= today && item.status !== "cancelled";
}

function buildFilterCombos(towns: string[]) {
	const combos: {
		town?: string;
		board?: string;
		kind?: string;
		soon: boolean;
	}[] = [];
	for (const town of [undefined, ...towns])
		for (const board of [undefined, ...BOARDS])
			for (const kind of [undefined, ...KINDS])
				for (const soon of [false, true])
					combos.push({ town, board, kind, soon });
	return combos;
}

async function checkCombo(
	worker: BuiltWorker,
	sorted: BundleItem[],
	today: string,
	combo: { town?: string; board?: string; kind?: string; soon: boolean },
	checks: DocketChecks,
) {
	const { town, board, kind, soon } = combo;
	const query = new URLSearchParams();
	if (town) query.set("town", slug(town));
	if (board) query.set("board", board);
	if (kind) query.set("kind", kind);
	if (soon) query.set("upcoming", "1");
	const path = query.size > 0 ? `/?${query}` : "/";
	const expected = sorted.filter(
		(item) =>
			(!town || item.town === town) &&
			(!board || item.board_type === board) &&
			(!kind || item.kind === kind) &&
			(!soon || upcoming(item, today)),
	);
	const { entries, pages } = await follow(worker, path, checks);
	checks.must(
		entries.join(" ") === expected.map(({ id }) => `/item/${id}`).join(" "),
		`${path} shows ${entries.length} items, not exactly the ${expected.length} it should, in order`,
	);
	checks.must(
		pages.length === Math.max(1, Math.ceil(expected.length / PAGE)) &&
			pages.every(({ entries: shown }) => shown.length <= PAGE),
		`${path} has ${pages.length} pages`,
	);
	const past = `${path}${query.size > 0 ? "&" : "?"}page=${pages.length + 1}`;
	checks.must(
		(await read(worker, past)).status === 404,
		`${past}, past the last page, answers 404`,
	);
	return Math.max(0, ...pages.map((p) => Buffer.byteLength(p.html)));
}

export async function lists(
	worker: BuiltWorker,
	bundle: BundleFile,
	today: string,
	checks: DocketChecks,
) {
	const { expect } = checks;
	const sorted = [...bundle.items].sort(newestFirst);
	const combos = buildFilterCombos(bundle.towns);
	let heaviest = 0;
	for (const combo of combos) {
		heaviest = Math.max(
			heaviest,
			await checkCombo(worker, sorted, today, combo, checks),
		);
	}
	expect(
		true,
		`${combos.length} combinations of filters each show exactly their items once, newest first, ${PAGE} a page, over the whole dataset`,
	);
	const home = await read(worker, "/");
	const weight = Buffer.byteLength(home.html);
	expect(
		weight < 120_000,
		`the default page is ${weight} bytes of HTML, under 120,000 (the heaviest list: ${heaviest})`,
	);
	expect(
		(await read(worker, "/?town=no-such-town")).status === 404 &&
			(await read(worker, "/town/no-such-town")).status === 404 &&
			(await read(worker, "/item/no-such-item-01")).status === 404 &&
			(await read(worker, "/item/%3Cscript%3E")).status === 404,
		"a town or an item that does not exist answers 404",
	);
	for (const query of [
		"?town=&board=&kind=&utm_source=x",
		"?board=constructor&kind=__proto__&upcoming=true",
		"?town=%7B%22a%22%3A1%7D&board=%5B1%5D&kind=null",
		"?town=%3Cscript%3E&town=x",
	]) {
		const odd = await read(worker, `/${query}`);
		expect(
			odd.status === 200 &&
				odd.canonical.join() === `${ORIGIN}/` &&
				odd.entries.join() === home.entries.join() &&
				!odd.meta.has("robots"),
			`${query}: what no filter means is dropped, and the page is the plain one`,
		);
	}
}

export async function items(
	worker: BuiltWorker,
	bundle: BundleFile,
	today: string,
	{ expect, must }: DocketChecks,
) {
	for (const item of bundle.items) {
		const page = await read(worker, `/item/${item.id}`);
		const quote = tidy(item.outcome_source_text);
		must(
			page.status === 200 && page.headings === 1,
			`/item/${item.id} answers ${page.status}`,
		);
		const times = (words: string) => tidy(words).split(quote).length - 1;
		must(
			page.quotes.length === 1 &&
				page.quotes[0] === quote &&
				times(page.main) === 1 + times(item.outcome) + times(item.request),
			`/item/${item.id} shows its quote once`,
		);
		must(
			page.references.includes(item.source_url),
			`/item/${item.id} links to its source document`,
		);
		for (const shown of [
			item.request,
			item.outcome,
			item.board,
			item.town,
			item.address,
			item.case_number,
			item.parcel as string | null,
			item.applicant_display as string | null,
			item.owner_display as string | null,
			item.subbody as string | null,
			item.status === "upcoming" && item.meeting_date < today
				? "Date has passed; outcome not collected yet"
				: item.status_label,
		])
			must(
				!shown || page.main.includes(tidy(shown)),
				`/item/${item.id} shows "${shown}"`,
			);
		must(
			page.canonical.join() === `${ORIGIN}/item/${item.id}` &&
				page.title.includes(item.town) &&
				(page.meta.get("description") ?? "").includes(item.board),
			`/item/${item.id} has its own title, description and canonical`,
		);
		must(
			page.references.some((reference) =>
				reference.startsWith("mailto:hello@civicobservatory.com?subject="),
			),
			`/item/${item.id} has a link to report an error`,
		);
	}
	expect(
		true,
		`${bundle.items.length} items each have a page with their own words, their quote once and a link to their document`,
	);
}

export async function towns(
	worker: BuiltWorker,
	bundle: BundleFile,
	checks: DocketChecks,
) {
	const { expect, must } = checks;
	const sorted = [...bundle.items].sort(newestFirst);
	let missing = 0;
	for (const source of bundle.sources) {
		const path = `/town/${slug(source.town)}`;
		const { entries, pages } = await follow(worker, path, checks);
		const front = pages[0] as Document;
		const blocked = source.boards.every(({ status }) => status === "blocked");
		must(
			entries.join(" ") ===
				sorted
					.filter((item) => item.town === source.town)
					.map(({ id }) => `/item/${id}`)
					.join(" "),
			`${path} shows exactly its items, once, newest first`,
		);
		must(
			front.references.includes(source.site) &&
				source.boards.every(
					({ board, note }) =>
						front.main.includes(tidy(board)) &&
						(!note || front.main.includes(tidy(note))),
				),
			`${path} says what is collected of each board`,
		);
		for (const meeting of bundle.meetings)
			if (meeting.town === source.town && meeting.item_count === 0)
				must(
					front.html.includes(`dateTime="${meeting.meeting_date}"`) ||
						front.html.includes(`datetime="${meeting.meeting_date}"`),
					`${path} lists its meeting of ${meeting.meeting_date}`,
				);
		for (const later of pages.slice(1))
			for (const meeting of bundle.meetings)
				must(
					meeting.town !== source.town ||
						meeting.item_count > 0 ||
						!later.html.includes(`"${meeting.id}"`),
					`a later page of ${path} carries the quiet meeting ${meeting.id}`,
				);
		must(
			blocked === front.main.includes(`${source.town} is not collected.`),
			`${path} says whether the town is collected`,
		);
		if (blocked) {
			missing += 1;
			const note = source.boards.find((board) => board.note)?.note;
			must(
				!note || front.main.split(tidy(note)).length >= 2,
				`${path} says why`,
			);
		}
	}
	expect(
		missing > 0,
		`${bundle.sources.length} towns have a page with exactly their items and what is and is not collected; ${missing} not collected, saying so and why`,
	);
	const method = await read(worker, "/method");
	expect(
		method.status === 200 &&
			bundle.sources.every(
				({ town, boards }) =>
					method.main.includes(town) &&
					boards.every(({ board }) => method.main.includes(tidy(board))),
			),
		"the method page lists every town and board",
	);
	const listed = [
		...(await (await worker.send("/sitemap.xml")).text()).matchAll(
			/<loc>([^<]+)<\/loc>/g,
		),
	].map((match) => match[1]);
	const expected = [
		"/",
		"/method",
		"/privacy",
		"/terms",
		...bundle.towns.map((town) => `/town/${slug(town)}`).sort(),
		...bundle.items.map(({ id }) => `/item/${id}`).sort(),
	].map((path) => `${ORIGIN}${path}`);
	expect(
		listed.join(" ") === expected.join(" "),
		`the sitemap lists exactly the ${expected.length} pages`,
	);
}

/** A town's later page does not read the quiet meetings: by the rows D1 read. */
export async function quietReads(
	worker: BuiltWorker,
	bundle: BundleFile,
	{ expect, must }: DocketChecks,
) {
	const town = bundle.towns
		.map((name) => ({
			path: `/town/${slug(name)}`,
			items: bundle.items.filter((item) => item.town === name).length,
		}))
		.sort((a, b) => b.items - a.items)[0] as { path: string; items: number };
	must(town.items > PAGE, `${town.path} has a second page`);
	const rowsRead = async (path: string) => {
		const page = await read(worker, path);
		const id = page.headers.get("x-request-id");
		for (let tries = 0; tries < 40; tries++) {
			const line = worker.lines.find((one) => one.includes(String(id)));
			if (line)
				return (JSON.parse(line) as { database: { rows_read: number } })
					.database.rows_read;
			await new Promise((resolve) => setTimeout(resolve, 50));
		}
		throw new Error(`no record of ${path}`);
	};
	const second = `${town.path}?page=2`;
	await worker.configure({ bindings: { APP_ENV: "preview" } });
	const before = [await rowsRead(town.path), await rowsRead(second)] as const;
	await worker.sql(
		`WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 200)
		INSERT INTO meetings (id, town_slug, board, board_type, meeting_date, meeting_type, status, minutes_status, item_count)
		SELECT 'quiet-' || i, ?1, 'A Board', 'zba', '2026-04-01', 'regular', 'held', 'posted', 0 FROM n`,
		town.path.replace("/town/", ""),
	);
	const after = [await rowsRead(town.path), await rowsRead(second)] as const;
	await worker.sql("DELETE FROM meetings WHERE id LIKE 'quiet-%'");
	expect(
		after[0] >= before[0] + 200 && after[1] === before[1],
		`with 200 more quiet meetings a town's first page reads ${after[0] - before[0]} more rows and its second ${after[1] - before[1]}`,
	);
}

export async function noRawNames(
	worker: BuiltWorker,
	bundle: BundleFile,
	{ expect, must }: DocketChecks,
) {
	const RAW = /^(applicant|owner|name)$/i;
	for (const table of [
		...TABLES,
		"settings",
		"signups",
		"signup_attempts",
		"counters",
	]) {
		const columns = await worker.sql(
			`SELECT name FROM pragma_table_info('${table}')`,
		);
		must(
			columns.length > 0 &&
				columns.every(({ name }) => !RAW.test(String(name))),
			`${table} has no raw name column`,
		);
	}
	const known = await worker.sql(
		"SELECT count(*) AS n FROM sqlite_schema WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '\\_cf%' ESCAPE '\\' AND name <> 'd1_migrations'",
	);
	expect(
		known[0]?.n === 10,
		"D1 has 10 tables, and none has a raw name column",
	);
	for (const path of [
		"/",
		"/method",
		...bundle.towns.map((town) => `/town/${slug(town)}`),
		...bundle.items.map(({ id }) => `/item/${id}`),
	]) {
		const { scripts } = await read(worker, path);
		must(
			!/[{,]"?(?:applicant_?(?:raw|name)|owner|name)"?:/i.test(scripts),
			`${path} carries no raw name field`,
		);
	}
	expect(true, "no page carries a raw name field in its data");
}
