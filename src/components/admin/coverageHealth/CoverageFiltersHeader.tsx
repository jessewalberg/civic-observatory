import { Button } from "@/components/ui/button";

import type { CoverageDashboardView } from "./useCoverageDashboard";

export function CoverageFiltersHeader({
	view,
}: {
	view: CoverageDashboardView;
}) {
	const { visibleRows, rows, setFilters } = view;
	return (
		<div className="p-4 border-b border-border">
			<div className="flex items-center justify-between gap-4">
				<div>
					<h2 className="font-display text-lg font-semibold text-foreground">
						Filters
					</h2>
					<p className="text-xs text-muted-foreground">
						Showing {visibleRows.length} of {rows.length} municipalities
					</p>
				</div>
				<Button
					type="button"
					variant="outline"
					size="sm"
					onClick={() =>
						setFilters({
							state: "all",
							activity: "all",
							verification: "all",
							healthState: "all",
							platform: "all",
							freshness: "all",
							failure: "all",
							coverage: "all",
						})
					}
				>
					Reset
				</Button>
			</div>
		</div>
	);
}
