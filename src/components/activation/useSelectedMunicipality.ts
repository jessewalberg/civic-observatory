import { useMemo } from "react";
import type { useActivationQueries } from "./useActivationQueries";
import type { useActivationState } from "./useActivationState";

export function useSelectedMunicipality({
	selectedMunicipalityId,
	municipalities,
}: Pick<ReturnType<typeof useActivationState>, "selectedMunicipalityId"> &
	Pick<ReturnType<typeof useActivationQueries>, "municipalities">) {
	const selectedMunicipality = useMemo(() => {
		if (!municipalities || !selectedMunicipalityId) return null;
		return (
			municipalities.find(
				(municipality) => municipality._id === selectedMunicipalityId,
			) ?? null
		);
	}, [municipalities, selectedMunicipalityId]);
	return { selectedMunicipality };
}
