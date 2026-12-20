import type { MeetingType } from "./municipalityDetailTypes";

export const meetingTypeLabels: Record<MeetingType, string> = {
	city_council: "City Council",
	school_board: "School Board",
	planning_commission: "Planning Commission",
	zoning_board: "Zoning Board",
	budget_committee: "Budget Committee",
	other: "Other",
};

export const MEETING_SKELETON_KEYS = [
	"meeting-skeleton-1",
	"meeting-skeleton-2",
	"meeting-skeleton-3",
	"meeting-skeleton-4",
	"meeting-skeleton-5",
];
