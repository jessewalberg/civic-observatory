import { Calendar } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";

import type { MunicipalityDetailView } from "./useMunicipalityDetailData";

export function MeetingEmptyState({ view }: { view: MunicipalityDetailView }) {
	const { hasActiveFilters, clearFilters } = view;
	return (
		<motion.div
			initial={{ opacity: 0, y: 20 }}
			animate={{ opacity: 1, y: 0 }}
			className="flex flex-col items-center justify-center py-16 text-center"
		>
			<div className="rounded-full bg-muted p-4 mb-4">
				<Calendar className="h-8 w-8 text-muted-foreground" />
			</div>
			<h3 className="font-display text-xl font-semibold text-foreground mb-2">
				No meetings found
			</h3>
			<p className="text-muted-foreground max-w-md mb-6">
				{hasActiveFilters
					? "No meetings match your current filters. Try adjusting them."
					: "No meetings have been recorded for this municipality yet."}
			</p>
			{hasActiveFilters && (
				<Button variant="outline" onClick={clearFilters}>
					Clear filters
				</Button>
			)}
		</motion.div>
	);
}
