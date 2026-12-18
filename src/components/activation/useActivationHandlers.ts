import type { useActivationQueries } from "./useActivationQueries";
import type { useActivationState } from "./useActivationState";
import type { useSelectedMunicipality } from "./useSelectedMunicipality";

export function useActivationHandlers({
	setSearchQuery,
	setSelectedState,
	setSelectedMunicipalityId,
	setSelectedTopics,
	setSelectedMeetingTypes,
}: Pick<
	ReturnType<typeof useActivationState>,
	| "setSearchQuery"
	| "setSelectedState"
	| "setSelectedMunicipalityId"
	| "setSelectedTopics"
	| "setSelectedMeetingTypes"
>) {
	const toggleTopic = (topic: string) => {
		setSelectedTopics((current) =>
			current.includes(topic)
				? current.filter((value) => value !== topic)
				: [...current, topic],
		);
	};
	const toggleMeetingType = (meetingType: string) => {
		setSelectedMeetingTypes((current) =>
			current.includes(meetingType)
				? current.filter((value) => value !== meetingType)
				: [...current, meetingType],
		);
	};
	const handleSearchQueryChange = (value: string) => {
		setSearchQuery(value);
		setSelectedMunicipalityId(null);
	};
	const handleStateChange = (value: string) => {
		setSelectedState(value === "all" ? "" : value);
		setSelectedMunicipalityId(null);
	};
	return {
		toggleTopic,
		toggleMeetingType,
		handleSearchQueryChange,
		handleStateChange,
	};
}

export type ActivationView = ReturnType<typeof useActivationState> &
	ReturnType<typeof useActivationQueries> &
	ReturnType<typeof useSelectedMunicipality> &
	ReturnType<typeof useActivationHandlers>;
