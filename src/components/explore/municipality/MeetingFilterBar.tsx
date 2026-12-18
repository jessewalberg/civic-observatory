import { Filter, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/button";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { meetingTypeLabels } from "./municipalityDetailConstants";
import type { MeetingType } from "./municipalityDetailTypes";

import type { MunicipalityDetailView } from "./useMunicipalityDetailData";

export function MeetingFilterBar({ view }: { view: MunicipalityDetailView }) {
	const {
		meetingType,
		handleTypeChange,
		meetingTypes,
		hasActiveFilters,
		clearFilters,
	} = view;
	return (
		<div className="sticky top-0 z-10 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
			<div className="container mx-auto px-4 py-4">
				<div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
					<div className="flex items-center gap-2 text-sm text-muted-foreground">
						<Filter className="h-4 w-4" />
						<span>Filter meetings:</span>
					</div>

					{/* Meeting Type Filter */}
					<Select value={meetingType || "all"} onValueChange={handleTypeChange}>
						<SelectTrigger className="w-full sm:w-[200px]">
							<SelectValue placeholder="All Types" />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">All Types</SelectItem>
							{(meetingTypes ?? []).map((type) => (
								<SelectItem key={type} value={type}>
									{meetingTypeLabels[type as MeetingType] ?? type}
								</SelectItem>
							))}
						</SelectContent>
					</Select>

					{/* Clear Filters */}
					<AnimatePresence>
						{hasActiveFilters && (
							<motion.div
								initial={{ opacity: 0, scale: 0.9 }}
								animate={{ opacity: 1, scale: 1 }}
								exit={{ opacity: 0, scale: 0.9 }}
							>
								<Button variant="ghost" size="sm" onClick={clearFilters}>
									<X className="h-4 w-4 mr-1" />
									Clear
								</Button>
							</motion.div>
						)}
					</AnimatePresence>
				</div>
			</div>
		</div>
	);
}
