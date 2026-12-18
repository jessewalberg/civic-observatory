import { useMemo } from "react";
import { useRead } from "@/lib/data";
import { api } from "../../../server/api";
import { ACTIVATION_RESULT_LIMIT } from "./activationConstants";
import type { useActivationState } from "./useActivationState";

export function useActivationQueries({
	selectedState,
	selectedMunicipalityId,
	user,
	normalizedSearchQuery,
}: Pick<
	ReturnType<typeof useActivationState>,
	"selectedState" | "selectedMunicipalityId" | "user" | "normalizedSearchQuery"
>) {
	const searchResults = useRead(
		api.functions.municipalities.queries.search,
		normalizedSearchQuery
			? {
					query: normalizedSearchQuery,
					state: selectedState || undefined,
					limit: ACTIVATION_RESULT_LIMIT,
				}
			: "skip",
	);
	const listResults = useRead(
		api.functions.municipalities.queries.list,
		!normalizedSearchQuery
			? {
					state: selectedState || undefined,
					activeOnly: true,
					limit: ACTIVATION_RESULT_LIMIT,
				}
			: "skip",
	);
	const stateGroups = useRead(
		api.functions.municipalities.queries.listByState,
		{
			activeOnly: true,
		},
	);
	const subscriptionCount = useRead(
		api.functions.subscriptions.queries.countByUser,
		user ? {} : "skip",
	);
	const alertCounts = useRead(
		api.functions.alerts.queries.countByUser,
		user ? {} : "skip",
	);
	const existingSubscription = useRead(
		api.functions.subscriptions.queries.getForMunicipality,
		user && selectedMunicipalityId
			? { municipalityId: selectedMunicipalityId }
			: "skip",
	);
	const availableStates = useMemo(() => {
		if (!stateGroups) return [];
		return stateGroups.map((group) => group.state);
	}, [stateGroups]);
	const municipalities = normalizedSearchQuery ? searchResults : listResults;
	return {
		stateGroups,
		subscriptionCount,
		alertCounts,
		existingSubscription,
		availableStates,
		municipalities,
	};
}
