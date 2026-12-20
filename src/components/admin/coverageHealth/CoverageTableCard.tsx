import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { CoverageTableHeader } from "./CoverageTableHeader";
import { CoverageTableRow } from "./CoverageTableRow";
import type { CoverageDashboardView } from "./useCoverageDashboard";

export function CoverageTableCard({ view }: { view: CoverageDashboardView }) {
	const { rows, visibleRows } = view;
	return (
		<Card>
			<div className="overflow-x-auto" data-testid="coverage-health-table">
				<Table>
					<CoverageTableHeader view={view} />
					<TableBody>
						{rows.length === 0 ? (
							<TableRow>
								<TableCell
									colSpan={10}
									className="text-center py-10 text-muted-foreground"
								>
									No backend coverage data yet.
								</TableCell>
							</TableRow>
						) : visibleRows.length === 0 ? (
							<TableRow>
								<TableCell
									colSpan={10}
									className="text-center py-10 text-muted-foreground"
								>
									No municipalities match these filters.
								</TableCell>
							</TableRow>
						) : (
							visibleRows.map((row) => (
								<CoverageTableRow
									key={row.municipality.id}
									view={view}
									row={row}
								/>
							))
						)}
					</TableBody>
				</Table>
			</div>
		</Card>
	);
}
