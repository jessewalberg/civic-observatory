import { MapPin, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";

import type { ActivationView } from "./useActivationHandlers";

export function ActivationSearchCard({ view }: { view: ActivationView }) {
	const {
		searchQuery,
		handleSearchQueryChange,
		selectedState,
		handleStateChange,
		availableStates,
	} = view;
	return (
		<Card className="p-4">
			<div className="flex flex-col gap-3 md:flex-row">
				<div className="relative flex-1">
					<Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
					<Input
						type="search"
						placeholder="Search covered municipalities"
						value={searchQuery}
						onChange={(event) => handleSearchQueryChange(event.target.value)}
						className="pl-9"
					/>
				</div>
				<Select
					value={selectedState || "all"}
					onValueChange={handleStateChange}
				>
					<SelectTrigger className="w-full md:w-[220px]">
						<MapPin className="mr-2 h-4 w-4 text-muted-foreground" />
						<SelectValue placeholder="All states" />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="all">All states</SelectItem>
						{availableStates.map((state) => (
							<SelectItem key={state} value={state}>
								{state}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			</div>
		</Card>
	);
}
