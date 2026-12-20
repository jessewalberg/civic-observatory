import type { api } from "../../../../server/api";
import type { Endpoint } from "../../../../server/contract";

type ResultOf<E> = E extends Endpoint<infer _A, infer R> ? R : never;
type RecentSummaryRow = ResultOf<
	typeof api.functions.meetings.queries.listRecentSummariesByMunicipality
>[number];

export type MunicipalityDetailLoaderData = {
	municipality: NonNullable<
		ResultOf<typeof api.functions.municipalities.queries.getByIdentifier>
	>;
	recentSummaries?: Array<
		Pick<RecentSummaryRow, "_id" | "slug" | "title" | "meetingDate">
	>;
};

export type MeetingType =
	| "city_council"
	| "school_board"
	| "planning_commission"
	| "zoning_board"
	| "budget_committee"
	| "other";
