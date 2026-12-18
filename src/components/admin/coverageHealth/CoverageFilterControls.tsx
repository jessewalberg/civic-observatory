import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { CoverageSelectFiltersPrimary } from "./CoverageSelectFiltersPrimary";
import { CoverageSelectFiltersSecondary } from "./CoverageSelectFiltersSecondary";
import type { CoverageDashboardView } from "./useCoverageDashboard";

export function CoverageFilterControls({
	view,
}: {
	view: CoverageDashboardView;
}) {
	const { filters, updateFilter } = view;
	return (
		<div className="p-4 grid gap-3 md:grid-cols-2 xl:grid-cols-9">
			<div className="relative md:col-span-2 xl:col-span-1">
				<Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
				<Input
					placeholder="Search name, state, platform..."
					value={filters.search ?? ""}
					onChange={(event) => updateFilter("search", event.target.value)}
					className="pl-9"
				/>
			</div>
			<CoverageSelectFiltersPrimary view={view} />
			<CoverageSelectFiltersSecondary view={view} />
		</div>
	);
}
