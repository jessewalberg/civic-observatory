import { TableCell } from "@/components/ui/table";
import type { CoverageDashboardRow } from "@/lib/coverageDashboard";
import {
	formatDateTime,
	formatLatestScrape,
	formatPercent,
	formatRelativeTime,
} from "./coverageFormat";
import { MetricLine } from "./coverageWidgets";

export function CoverageActivityCells({ row }: { row: CoverageDashboardRow }) {
	return (
		<>
			<TableCell className="min-w-[150px]">
				<div className="flex flex-col">
					<span className="text-sm text-foreground">
						{formatRelativeTime(
							row.health.latestScrape?.at ?? row.health.freshness.lastScrapedAt,
						)}
					</span>
					<span className="text-xs text-muted-foreground">
						{formatLatestScrape(row)}
					</span>
				</div>
			</TableCell>
			<TableCell className="min-w-[150px]">
				<div className="flex flex-col">
					<span className="text-sm text-foreground">
						{formatRelativeTime(row.health.summaryStatus.lastSummarizedAt)}
					</span>
					<span className="text-xs text-muted-foreground">
						{formatDateTime(row.health.summaryStatus.lastSummarizedAt)}
					</span>
				</div>
			</TableCell>
			<TableCell className="min-w-[150px]">
				<div className="space-y-1">
					<MetricLine label="docs" value={row.health.documentAvailabilityPct} />
					<MetricLine
						label="summaries"
						value={row.health.summaryStatus.summaryCoveragePct}
					/>
				</div>
			</TableCell>
			<TableCell>
				<span className="text-sm text-muted-foreground">
					{formatPercent(row.health.scrapeSuccessRate)}
				</span>
			</TableCell>
		</>
	);
}
