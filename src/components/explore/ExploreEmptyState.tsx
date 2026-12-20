import { Building2 } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";

import type { ExploreView } from "./useExploreData";

export function ExploreEmptyState({ view }: { view: ExploreView }) {
	const {
		searchQuery,
		selectedState,
		hasActiveFilters,
		clearFilters,
		setIsCoverageRequestOpen,
	} = view;
	return (
		<motion.div
			initial={{ opacity: 0, y: 20 }}
			animate={{ opacity: 1, y: 0 }}
			className="flex flex-col items-center justify-center py-16 text-center"
		>
			<div className="rounded-full bg-muted p-4 mb-4">
				<Building2 className="h-8 w-8 text-muted-foreground" />
			</div>
			<h3 className="font-display text-xl font-semibold text-foreground mb-2">
				No municipalities found
			</h3>
			<p className="text-muted-foreground max-w-md mb-6">
				{searchQuery.trim()
					? `We couldn't find any municipalities matching "${searchQuery}".`
					: selectedState
						? `No municipalities are available in ${selectedState} yet.`
						: "No municipalities are available yet."}
			</p>
			<div className="flex flex-wrap items-center justify-center gap-3">
				{hasActiveFilters && (
					<Button variant="outline" onClick={clearFilters}>
						Clear filters
					</Button>
				)}
				<Button onClick={() => setIsCoverageRequestOpen(true)}>
					Request coverage
				</Button>
			</div>
		</motion.div>
	);
}
