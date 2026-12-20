import { Badge } from "@/components/ui/badge";
import { TableCell, TableRow } from "@/components/ui/table";
import type { CoverageDashboardRow } from "@/lib/coverageDashboard";
import { CoverageActivityCells } from "./CoverageActivityCells";
import {
	CoverageStatusControls,
	CoverageVisibilityCell,
	coverageStatusFor,
	HealthBadge,
} from "./coverageBadges";
import { formatRelativeTime } from "./coverageFormat";
import type { CoverageDashboardView } from "./useCoverageDashboard";

export function CoverageTableRow({
	view,
	row,
}: {
	view: CoverageDashboardView;
	row: CoverageDashboardRow;
}) {
	const { coverageUpdatingIds, handleCoverageStatusChange } = view;
	return (
		<TableRow>
			<TableCell className="min-w-[220px]">
				<div className="flex flex-col">
					<span className="font-medium text-foreground">
						{row.municipality.name}
					</span>
					<span className="text-xs text-muted-foreground">
						{row.municipality.state}
						{row.municipality.isVerified ? " · verified" : ""}
					</span>
				</div>
			</TableCell>
			<TableCell>
				<HealthBadge state={row.health.state} />
			</TableCell>
			<TableCell>
				<CoverageVisibilityCell row={row} />
			</TableCell>
			<TableCell>
				<Badge variant="outline" className="text-xs capitalize">
					{row.municipality.platform}
				</Badge>
			</TableCell>
			<CoverageActivityCells row={row} />
			<TableCell className="min-w-[220px] max-w-[280px]">
				{row.health.lastFailure ? (
					<div className="flex flex-col">
						<span className="truncate text-sm text-red-300">
							{row.health.lastFailure.message}
						</span>
						<span className="text-xs text-muted-foreground">
							{formatRelativeTime(row.health.lastFailure.at)}
						</span>
					</div>
				) : (
					<span className="text-sm text-muted-foreground">None</span>
				)}
			</TableCell>
			<TableCell className="min-w-[260px] text-right">
				<CoverageStatusControls
					status={coverageStatusFor(row.municipality)}
					disabled={coverageUpdatingIds.has(row.municipality.id)}
					onChange={(status) =>
						handleCoverageStatusChange({
							municipalityId: row.municipality.id,
							municipalityName: row.municipality.name,
							status,
						})
					}
				/>
			</TableCell>
		</TableRow>
	);
}
