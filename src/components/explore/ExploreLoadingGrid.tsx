import { MunicipalityCardSkeleton } from "@/components/MunicipalityCard";
import { MUNICIPALITY_SKELETON_KEYS } from "./exploreConstants";

export function ExploreLoadingGrid() {
	return (
		<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
			{MUNICIPALITY_SKELETON_KEYS.map((key) => (
				<MunicipalityCardSkeleton key={key} />
			))}
		</div>
	);
}
