import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import type { CoverageDashboardFilters } from "@/lib/coverageDashboard";

import type { CoverageDashboardView } from "./useCoverageDashboard";

export function CoverageSelectFiltersPrimary({
	view,
}: {
	view: CoverageDashboardView;
}) {
	const { filters, updateFilter, stateOptions } = view;
	return (
		<>
			<Select
				value={filters.state ?? "all"}
				onValueChange={(value) => updateFilter("state", value)}
			>
				<SelectTrigger>
					<SelectValue placeholder="State" />
				</SelectTrigger>
				<SelectContent>
					<SelectItem value="all">All States</SelectItem>
					{stateOptions.map((state) => (
						<SelectItem key={state} value={state}>
							{state}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
			<Select
				value={filters.activity ?? "all"}
				onValueChange={(value) =>
					updateFilter(
						"activity",
						value as CoverageDashboardFilters["activity"],
					)
				}
			>
				<SelectTrigger>
					<SelectValue placeholder="Active" />
				</SelectTrigger>
				<SelectContent>
					<SelectItem value="all">All Activity</SelectItem>
					<SelectItem value="active">Active</SelectItem>
					<SelectItem value="inactive">Inactive</SelectItem>
				</SelectContent>
			</Select>
			<Select
				value={filters.verification ?? "all"}
				onValueChange={(value) =>
					updateFilter(
						"verification",
						value as CoverageDashboardFilters["verification"],
					)
				}
			>
				<SelectTrigger>
					<SelectValue placeholder="Verified" />
				</SelectTrigger>
				<SelectContent>
					<SelectItem value="all">All Verification</SelectItem>
					<SelectItem value="verified">Verified</SelectItem>
					<SelectItem value="unverified">Unverified</SelectItem>
				</SelectContent>
			</Select>
			<Select
				value={filters.healthState ?? "all"}
				onValueChange={(value) =>
					updateFilter(
						"healthState",
						value as CoverageDashboardFilters["healthState"],
					)
				}
			>
				<SelectTrigger>
					<SelectValue placeholder="Health" />
				</SelectTrigger>
				<SelectContent>
					<SelectItem value="all">All Health</SelectItem>
					<SelectItem value="live">Live</SelectItem>
					<SelectItem value="stale">Stale</SelectItem>
					<SelectItem value="failing">Failing</SelectItem>
					<SelectItem value="pending">Pending</SelectItem>
					<SelectItem value="unsupported">Unsupported</SelectItem>
					<SelectItem value="never-probed">Never Probed</SelectItem>
				</SelectContent>
			</Select>
		</>
	);
}
