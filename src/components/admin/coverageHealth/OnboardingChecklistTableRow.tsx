import { TableCell, TableRow } from "@/components/ui/table";
import {
	CoverageStatusBadge,
	CoverageStatusControls,
	coverageStatusFor,
	OnboardingStatusBadge,
} from "./coverageBadges";
import type { OnboardingChecklistRow } from "./coverageTypes";
import type { CoverageDashboardView } from "./useCoverageDashboard";

export function OnboardingChecklistTableRow({
	view,
	row,
}: {
	view: CoverageDashboardView;
	row: OnboardingChecklistRow;
}) {
	const { coverageUpdatingIds, handleCoverageStatusChange } = view;
	return (
		<TableRow>
			<TableCell className="min-w-[200px]">
				<div className="flex flex-col">
					<span className="font-medium text-foreground">
						{row.municipality.name}
					</span>
					<span className="text-xs text-muted-foreground">
						{row.municipality.state}
					</span>
				</div>
			</TableCell>
			<TableCell>
				<OnboardingStatusBadge status={row.overallStatus} />
			</TableCell>
			<TableCell>
				<CoverageStatusBadge status={coverageStatusFor(row.municipality)} />
			</TableCell>
			{[
				"source_url",
				"platform_detection",
				"test_scrape",
				"first_summary",
				"publish_state",
			].map((stepKey) => {
				const step = row.steps.find((candidate) => candidate.key === stepKey);
				return (
					<TableCell key={stepKey}>
						{step ? (
							<OnboardingStatusBadge status={step.status} short />
						) : (
							<span className="text-xs text-muted-foreground">N/A</span>
						)}
					</TableCell>
				);
			})}
			<TableCell className="min-w-[220px] max-w-[320px]">
				<span className="text-sm text-foreground">
					{row.nextAction ?? "Ready"}
				</span>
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
