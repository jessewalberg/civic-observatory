import { MapPin, Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { US_STATES } from "@/lib/usStates";

import type { ExploreView } from "./useExploreData";

export function ExploreFilterBar({ view }: { view: ExploreView }) {
	const {
		searchQuery,
		setSearchQuery,
		selectedState,
		setSelectedState,
		availableStates,
		hasActiveFilters,
		clearFilters,
	} = view;
	return (
		<div className="sticky top-0 z-10 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
			<div className="container mx-auto px-4 py-4">
				<div className="flex flex-col sm:flex-row gap-3">
					{/* Search Input */}
					<div className="relative flex-1 max-w-md">
						<Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
						<Input
							type="search"
							placeholder="Search municipalities..."
							value={searchQuery}
							onChange={(e) => setSearchQuery(e.target.value)}
							className="pl-9"
						/>
					</div>

					{/* State Filter */}
					<Select
						value={selectedState || "all"}
						onValueChange={(value) =>
							setSelectedState(value === "all" ? "" : value)
						}
					>
						<SelectTrigger className="w-full sm:w-[200px]">
							<MapPin className="h-4 w-4 mr-2 text-muted-foreground" />
							<SelectValue placeholder="All States" />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">All States</SelectItem>
							{(availableStates.length > 0 ? availableStates : US_STATES).map(
								(state) => (
									<SelectItem key={state} value={state}>
										{state}
									</SelectItem>
								),
							)}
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
								<Button
									variant="ghost"
									size="sm"
									onClick={clearFilters}
									className="h-10"
								>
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
