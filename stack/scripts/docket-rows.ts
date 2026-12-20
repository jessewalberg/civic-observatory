import { slugOf } from "../src/lib/docket";
import type { Bundle } from "./docket-bundle";
import type { Statement, Value } from "./local-d1";

type Record_ = Record<string, unknown>;

/**
 * Rows as JSON, in pieces that fit a D1 statement however it is sent
 * (100,000 bytes).
 */
function pieces(rows: Record<string, Value>[]): string[] {
	const found: string[] = [];
	let piece: string[] = [];
	let size = 2;
	for (const row of rows) {
		const text = JSON.stringify(row);
		const bytes = Buffer.byteLength(text) + 1;
		if (size + bytes > 80_000 && piece.length > 0) {
			found.push(`[${piece.join(",")}]`);
			piece = [];
			size = 2;
		}
		piece.push(text);
		size += bytes;
	}
	if (piece.length > 0) found.push(`[${piece.join(",")}]`);
	return found;
}

/** Inserts rows that all have the same columns. */
export function inserts(
	table: string,
	rows: Record<string, Value>[],
): Statement[] {
	const columns = Object.keys(rows[0] ?? {});
	const sql = `INSERT INTO ${table} (${columns.join(", ")}) SELECT ${columns
		.map((column) => `json_extract(value, '$.${column}')`)
		.join(", ")} FROM json_each(?1)`;
	return pieces(rows).map((piece) => [sql, [piece]]);
}

export const value = (from: unknown): Value =>
	typeof from === "boolean"
		? Number(from)
		: typeof from === "string" || typeof from === "number"
			? from
			: null;

const slug = (town: unknown) => slugOf(String(town));
const pick = (from: Record_, columns: string[]) =>
	Object.fromEntries(columns.map((column) => [column, value(from[column])]));

export function townRows(bundle: Bundle) {
	return bundle.sources.map((source) => ({
		slug: slug(source.town),
		...pick(source, ["town", "platform", "site"]),
	}));
}

export function boardRows(bundle: Bundle) {
	return bundle.sources.flatMap((source) =>
		source.boards.map((board, position) => ({
			town_slug: slug(source.town),
			position,
			...pick(board, ["board", "minutes_online", "status", "note"]),
		})),
	);
}

export function meetingRows(bundle: Bundle) {
	return bundle.meetings.map((meeting) => ({
		town_slug: slug(meeting.town),
		...pick(meeting, [
			"id",
			"board",
			"board_type",
			"subbody",
			"meeting_date",
			"meeting_type",
			"status",
			"agenda_url",
			"minutes_url",
			"minutes_status",
			"minutes_note",
			"note",
			"item_count",
		]),
	}));
}

export function itemRows(bundle: Bundle) {
	return bundle.items.map((item) => {
		const address = (item.address_source ?? {}) as Record_;
		return {
			meeting_id: bundle.meetingOf.get(item.id) ?? null,
			town_slug: slug(item.town),
			quote: value(item.outcome_source_text),
			address_source_url: value(address.url),
			address_source_label: value(address.label),
			address_source_text: value(address.text),
			address_source_ocr: value(address.ocr),
			...pick(item, [
				"id",
				"board",
				"board_type",
				"subbody",
				"meeting_date",
				"meeting_type",
				"kind",
				"case_number",
				"address",
				"parcel",
				"applicant_display",
				"owner_display",
				"request",
				"status",
				"status_label",
				"outcome",
				"source_type",
				"source_url",
				"source_ocr",
				"agenda_url",
				"minutes_url",
				"collected_at",
			]),
		};
	});
}
