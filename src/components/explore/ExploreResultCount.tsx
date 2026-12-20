import { motion } from "motion/react";

import type { ExploreView } from "./useExploreData";

export function ExploreResultCount({ view }: { view: ExploreView }) {
	const { filteredMunicipalities, selectedState, searchQuery } = view;
	return (
		<motion.p
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			className="text-sm text-muted-foreground mb-6"
		>
			{filteredMunicipalities.length}{" "}
			{filteredMunicipalities.length === 1 ? "municipality" : "municipalities"}{" "}
			found
			{selectedState && ` in ${selectedState}`}
			{searchQuery.trim() && ` matching "${searchQuery}"`}
		</motion.p>
	);
}
