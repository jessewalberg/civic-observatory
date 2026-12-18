import { useRead } from "@/lib/data";
import { api } from "../../../../server/api";
import type { MeetingType } from "./municipalityDetailTypes";
import type { useMunicipalityDetailState } from "./useMunicipalityDetailState";

export function useMunicipalityDetailData({
	meetingType,
	setMeetingType,
	cursor,
	setCursor,
	municipality,
	resolvedMunicipalityId,
	user,
}: Pick<
	ReturnType<typeof useMunicipalityDetailState>,
	| "meetingType"
	| "setMeetingType"
	| "cursor"
	| "setCursor"
	| "municipality"
	| "resolvedMunicipalityId"
	| "user"
>) {
	const existingSubscription = useRead(
		api.functions.subscriptions.queries.getForMunicipality,
		user && resolvedMunicipalityId
			? {
					municipalityId: resolvedMunicipalityId,
				}
			: "skip",
	);
	// Get subscription count for limit checking
	const subscriptionCount = useRead(
		api.functions.subscriptions.queries.countByUser,
		user ? {} : "skip",
	);
	// Subscription limits by tier
	const subscriptionLimit = user?.tier === "pro" ? Infinity : 5;
	const canSubscribe =
		!existingSubscription &&
		(subscriptionCount?.total ?? 0) < subscriptionLimit;
	// Fetch meeting types available for this municipality
	const meetingTypes = useRead(
		api.functions.meetings.queries.getMeetingTypes,
		resolvedMunicipalityId
			? { municipalityId: resolvedMunicipalityId }
			: "skip",
	);
	// Fetch meetings with filters and pagination
	const meetingsData = useRead(
		api.functions.meetings.queries.listByMunicipality,
		resolvedMunicipalityId
			? {
					municipalityId: resolvedMunicipalityId,
					meetingType:
						meetingType && meetingType !== "all"
							? (meetingType as MeetingType)
							: undefined,
					limit: 10,
					cursor: cursor ?? undefined,
				}
			: "skip",
	);
	// Fetch meeting count
	const meetingCount = useRead(
		api.functions.meetings.queries.countByMunicipality,
		resolvedMunicipalityId
			? { municipalityId: resolvedMunicipalityId }
			: "skip",
	);
	const isLoading = municipality === undefined;
	const hasActiveFilters = meetingType && meetingType !== "all";
	const municipalityCoverageBadge =
		meetingsData?.municipalityCoverageBadge ?? municipality?.coverageBadge;
	const clearFilters = () => {
		setMeetingType("");
		setCursor(null);
	};
	const loadMore = () => {
		if (meetingsData?.nextCursor) {
			setCursor(meetingsData.nextCursor);
		}
	};
	// Handle filter change - reset cursor
	const handleTypeChange = (value: string) => {
		setMeetingType(value);
		setCursor(null);
	};
	return {
		existingSubscription,
		canSubscribe,
		meetingTypes,
		meetingsData,
		meetingCount,
		isLoading,
		hasActiveFilters,
		municipalityCoverageBadge,
		clearFilters,
		loadMore,
		handleTypeChange,
	};
}

export type MunicipalityDetailView = ReturnType<
	typeof useMunicipalityDetailState
> &
	ReturnType<typeof useMunicipalityDetailData>;
