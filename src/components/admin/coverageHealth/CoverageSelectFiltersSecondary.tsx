import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import type { CoverageDashboardFilters } from "@/lib/coverageDashboard";

import type { CoverageDashboardView } from "./useCoverageDashboard";

export function CoverageSelectFiltersSecondary({
	view,
}: {
	view: CoverageDashboardView;
}) {
	const { filters, updateFilter } = view;
	return (
		<>
			<Select
				value={filters.platform ?? "all"}
				onValueChange={(value) =>
					updateFilter(
						"platform",
						value as CoverageDashboardFilters["platform"],
					)
				}
			>
				<SelectTrigger>
					<SelectValue placeholder="Platform" />
				</SelectTrigger>
				<SelectContent>
					<SelectItem value="all">All Platforms</SelectItem>
					<SelectItem value="civicplus">CivicPlus</SelectItem>
					<SelectItem value="granicus">Granicus</SelectItem>
					<SelectItem value="generic">Generic</SelectItem>
					<SelectItem value="manual">Manual</SelectItem>
				</SelectContent>
			</Select>
			<Select
				value={filters.freshness ?? "all"}
				onValueChange={(value) =>
					updateFilter(
						"freshness",
						value as CoverageDashboardFilters["freshness"],
					)
				}
			>
				<SelectTrigger>
					<SelectValue placeholder="Freshness" />
				</SelectTrigger>
				<SelectContent>
					<SelectItem value="all">All Freshness</SelectItem>
					<SelectItem value="fresh">Fresh</SelectItem>
					<SelectItem value="stale">Stale</SelectItem>
					<SelectItem value="never">Never Scraped</SelectItem>
				</SelectContent>
			</Select>
			<Select
				value={filters.failure ?? "all"}
				onValueChange={(value) =>
					updateFilter("failure", value as CoverageDashboardFilters["failure"])
				}
			>
				<SelectTrigger>
					<SelectValue placeholder="Failures" />
				</SelectTrigger>
				<SelectContent>
					<SelectItem value="all">All Failures</SelectItem>
					<SelectItem value="has-failure">Has Failure</SelectItem>
					<SelectItem value="none">No Failure</SelectItem>
				</SelectContent>
			</Select>
			<Select
				value={filters.coverage ?? "all"}
				onValueChange={(value) =>
					updateFilter(
						"coverage",
						value as CoverageDashboardFilters["coverage"],
					)
				}
			>
				<SelectTrigger>
					<SelectValue placeholder="Coverage" />
				</SelectTrigger>
				<SelectContent>
					<SelectItem value="all">All Coverage</SelectItem>
					<SelectItem value="complete">Complete</SelectItem>
					<SelectItem value="attention">Needs Attention</SelectItem>
					<SelectItem value="needs-documents">Needs Documents</SelectItem>
					<SelectItem value="needs-summaries">Needs Summaries</SelectItem>
					<SelectItem value="no-meetings">No Meetings</SelectItem>
				</SelectContent>
			</Select>
		</>
	);
}
