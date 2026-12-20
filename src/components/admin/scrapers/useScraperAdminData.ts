import { useState } from "react";
import { useRead } from "@/lib/data";
import { api } from "../../../../server/api";
import type { ValidationDisplayRun } from "./scrapersTypes";

export function useScraperAdminData() {
	const [expandedId, setExpandedId] = useState<string | null>(null);
	const [scrapingIds, setScrapingIds] = useState<Set<string>>(new Set());
	const [batchRunning, setBatchRunning] = useState<string | null>(null);
	const [retryingIds, setRetryingIds] = useState<Set<string>>(new Set());
	const [platformFilter, setPlatformFilter] = useState<string>("all");
	const [tableSearch, setTableSearch] = useState("");
	const [tablePlatform, setTablePlatform] = useState<string>("all");
	const [tableScrapeStatus, setTableScrapeStatus] = useState<string>("all");
	const [validationMunicipalityId, setValidationMunicipalityId] =
		useState<string>("source-url");
	const [validationSourceUrl, setValidationSourceUrl] = useState("");
	const [validationPlatform, setValidationPlatform] = useState<string>("auto");
	const [isValidating, setIsValidating] = useState(false);
	const [validationResult, setValidationResult] =
		useState<ValidationDisplayRun | null>(null);
	// Queries
	const isAdmin = useRead(api.functions.users.queries.isAdmin, {});
	const stats = useRead(api.functions.scrapeJobs.queries.getStats, {});
	const recentJobs = useRead(api.functions.scrapeJobs.queries.getRecent, {
		limit: 20,
	});
	const runningJobs = useRead(api.functions.scrapeJobs.queries.getRunning, {});
	const failedJobs = useRead(api.functions.scrapeJobs.queries.getFailed, {
		limit: 10,
	});
	const validationRuns = useRead(
		api.functions.scrapers.queries.listValidationRuns,
		{
			limit: 5,
		},
	);
	const municipalities = useRead(api.functions.municipalities.queries.list, {});
	return {
		expandedId,
		setExpandedId,
		scrapingIds,
		setScrapingIds,
		batchRunning,
		setBatchRunning,
		retryingIds,
		setRetryingIds,
		platformFilter,
		setPlatformFilter,
		tableSearch,
		setTableSearch,
		tablePlatform,
		setTablePlatform,
		tableScrapeStatus,
		setTableScrapeStatus,
		validationMunicipalityId,
		setValidationMunicipalityId,
		validationSourceUrl,
		setValidationSourceUrl,
		validationPlatform,
		setValidationPlatform,
		isValidating,
		setIsValidating,
		validationResult,
		setValidationResult,
		isAdmin,
		stats,
		recentJobs,
		runningJobs,
		failedJobs,
		validationRuns,
		municipalities,
	};
}
