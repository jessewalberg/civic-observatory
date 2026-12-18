import { Card } from "@/components/ui/card";
import { CoverageFilterControls } from "./CoverageFilterControls";
import { CoverageFiltersHeader } from "./CoverageFiltersHeader";
import type { CoverageDashboardView } from "./useCoverageDashboard";

export function CoverageFiltersCard({ view }: { view: CoverageDashboardView }) {
	return (
		<Card className="mb-6">
			<CoverageFiltersHeader view={view} />
			<CoverageFilterControls view={view} />
		</Card>
	);
}
