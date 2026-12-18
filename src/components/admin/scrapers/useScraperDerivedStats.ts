import type { useScraperAdminData } from "./useScraperAdminData";
import type { useScraperScrapeActions } from "./useScraperScrapeActions";
import type { useScraperValidationActions } from "./useScraperValidationActions";

export function useScraperDerivedStats({
	tableSearch,
	tablePlatform,
	tableScrapeStatus,
	validationMunicipalityId,
	validationSourceUrl,
	stats,
	municipalities,
}: Pick<
	ReturnType<typeof useScraperAdminData>,
	| "tableSearch"
	| "tablePlatform"
	| "tableScrapeStatus"
	| "validationMunicipalityId"
	| "validationSourceUrl"
	| "stats"
	| "municipalities"
>) {
	const filteredMunicipalities = municipalities?.filter((m) => {
		const matchesSearch =
			!tableSearch ||
			m.name.toLowerCase().includes(tableSearch.toLowerCase()) ||
			m.state.toLowerCase().includes(tableSearch.toLowerCase());
		const matchesPlatform =
			tablePlatform === "all" || m.platform === tablePlatform;
		const matchesScrapeStatus =
			tableScrapeStatus === "all" ||
			(tableScrapeStatus === "success" && m.lastScrapeStatus === "success") ||
			(tableScrapeStatus === "failed" && m.lastScrapeStatus === "failed") ||
			(tableScrapeStatus === "partial" && m.lastScrapeStatus === "partial") ||
			(tableScrapeStatus === "never" && !m.lastScrapedAt);
		return matchesSearch && matchesPlatform && matchesScrapeStatus;
	});
	// Calculate derived stats
	const totalMunicipalities = municipalities?.length ?? 0;
	const activeMunicipalities =
		municipalities?.filter((m) => m.isActive && m.platform !== "manual")
			.length ?? 0;
	const successRate =
		stats && stats.total > 0
			? Math.round((stats.completed / stats.total) * 100)
			: 0;
	const canRunValidation =
		validationMunicipalityId !== "source-url" ||
		validationSourceUrl.trim().length > 0;
	return {
		filteredMunicipalities,
		totalMunicipalities,
		activeMunicipalities,
		successRate,
		canRunValidation,
	};
}

export type ScrapersView = ReturnType<typeof useScraperAdminData> &
	ReturnType<typeof useScraperScrapeActions> &
	ReturnType<typeof useScraperValidationActions> &
	ReturnType<typeof useScraperDerivedStats>;
