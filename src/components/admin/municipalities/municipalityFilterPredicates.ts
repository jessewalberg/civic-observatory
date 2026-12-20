interface FilterableMunicipality {
	name: string;
	state: string;
	platform?: string | null;
	isActive?: boolean | null;
	isVerified?: boolean | null;
	lastScrapeStatus?: string | null;
	lastScrapedAt?: number | null;
}

export interface MunicipalityFilterValues {
	searchQuery: string;
	filterPlatform: string;
	filterStatus: string;
	filterScrapeStatus: string;
}

function matchesSearch(m: FilterableMunicipality, searchQuery: string) {
	return (
		!searchQuery ||
		m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
		m.state.toLowerCase().includes(searchQuery.toLowerCase())
	);
}

function matchesStatus(m: FilterableMunicipality, filterStatus: string) {
	return (
		filterStatus === "all" ||
		(filterStatus === "active" && m.isActive) ||
		(filterStatus === "inactive" && !m.isActive) ||
		(filterStatus === "verified" && m.isVerified)
	);
}

function matchesScrapeStatus(
	m: FilterableMunicipality,
	filterScrapeStatus: string,
) {
	return (
		filterScrapeStatus === "all" ||
		(filterScrapeStatus === "success" && m.lastScrapeStatus === "success") ||
		(filterScrapeStatus === "failed" && m.lastScrapeStatus === "failed") ||
		(filterScrapeStatus === "partial" && m.lastScrapeStatus === "partial") ||
		(filterScrapeStatus === "never" && !m.lastScrapedAt)
	);
}

export function filterMunicipalities<T extends FilterableMunicipality>(
	municipalities: T[] | undefined,
	filters: MunicipalityFilterValues,
) {
	return municipalities?.filter((m) => {
		const matchesPlatform =
			filters.filterPlatform === "all" || m.platform === filters.filterPlatform;
		return (
			matchesSearch(m, filters.searchQuery) &&
			matchesPlatform &&
			matchesStatus(m, filters.filterStatus) &&
			matchesScrapeStatus(m, filters.filterScrapeStatus)
		);
	});
}
