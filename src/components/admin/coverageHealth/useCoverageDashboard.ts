import { useMemo, useState } from "react";
import { useCoverageStatusUpdates } from "@/components/admin/coverageHealth/useCoverageStatusUpdates";
import {
	type CoverageDashboardFilters,
	type CoverageDashboardRow,
	type CoverageDashboardSort,
	getCoverageAlerts,
	getCoverageDashboardRows,
	getCoverageDashboardStats,
	getCoveragePlatformStats,
} from "@/lib/coverageDashboard";
import { useRead } from "@/lib/data";
import { api } from "../../../../server/api";
import type { OnboardingChecklistRow } from "./coverageTypes";

export function useCoverageDashboard() {
	const coverageRows = useRead(
		api.functions.municipalities.queries.listCoverageHealth,
		{},
	) as CoverageDashboardRow[] | null | undefined;
	const onboardingChecklists = useRead(
		api.functions.municipalities.queries.listOnboardingChecklists,
		{},
	) as OnboardingChecklistRow[] | null | undefined;
	const { coverageUpdatingIds, handleCoverageStatusChange } =
		useCoverageStatusUpdates();
	const [filters, setFilters] = useState<CoverageDashboardFilters>({
		state: "all",
		activity: "all",
		verification: "all",
		healthState: "all",
		platform: "all",
		freshness: "all",
		failure: "all",
		coverage: "all",
	});
	const [sort, setSort] = useState<CoverageDashboardSort>({
		key: "health",
		direction: "asc",
	});
	const rows = coverageRows ?? [];
	const checklistRows = onboardingChecklists ?? [];
	const nextChecklistRows = useMemo(
		() =>
			checklistRows
				.filter((row) => row.overallStatus !== "completed")
				.slice(0, 5),
		[checklistRows],
	);
	const stats = useMemo(() => getCoverageDashboardStats(rows), [rows]);
	const platformStats = useMemo(() => getCoveragePlatformStats(rows), [rows]);
	const coverageAlerts = useMemo(() => getCoverageAlerts(rows), [rows]);
	const visibleRows = useMemo(
		() => getCoverageDashboardRows(rows, filters, sort),
		[rows, filters, sort],
	);
	const stateOptions = useMemo(
		() =>
			Array.from(new Set(rows.map((row) => row.municipality.state))).sort(
				(a, b) => a.localeCompare(b),
			),
		[rows],
	);
	const updateFilter = <K extends keyof CoverageDashboardFilters>(
		key: K,
		value: CoverageDashboardFilters[K],
	) => {
		setFilters((current) => ({ ...current, [key]: value }));
	};
	const updateSort = (key: CoverageDashboardSort["key"]) => {
		setSort((current) => ({
			key,
			direction:
				current.key === key && current.direction === "asc" ? "desc" : "asc",
		}));
	};
	return {
		coverageRows,
		onboardingChecklists,
		coverageUpdatingIds,
		handleCoverageStatusChange,
		filters,
		setFilters,
		sort,
		rows,
		nextChecklistRows,
		stats,
		platformStats,
		coverageAlerts,
		visibleRows,
		stateOptions,
		updateFilter,
		updateSort,
	};
}

export type CoverageDashboardView = ReturnType<typeof useCoverageDashboard>;
