import { useMemo, useState } from "react";
import { useRead } from "@/lib/data";
import { usePublicAuthState } from "@/lib/publicAuth";
import { api } from "../../../server/api";

export function useExploreData() {
	const [searchQuery, setSearchQuery] = useState("");
	const [selectedState, setSelectedState] = useState<string>("");
	const [isCoverageRequestOpen, setIsCoverageRequestOpen] = useState(false);
	const publicAuth = usePublicAuthState();
	// Fetch municipalities - use search if query exists, otherwise list
	const searchResults = useRead(
		api.functions.municipalities.queries.search,
		searchQuery.trim() ? { query: searchQuery, limit: 50 } : "skip",
	);
	const listResults = useRead(
		api.functions.municipalities.queries.list,
		!searchQuery.trim()
			? { state: selectedState || undefined, activeOnly: true }
			: "skip",
	);
	// Fetch meeting counts for each municipality
	const municipalitiesWithStats = useRead(
		api.functions.municipalities.queries.listByState,
		{ activeOnly: true },
	);
	// Create a map of municipality ID to meeting count
	const meetingCounts = useMemo(() => {
		const counts: Record<string, number> = {};
		// We'll use getStats for each, but for now just show 0
		// In a real app, you'd batch this or include in the list query
		return counts;
	}, []);
	// Determine which results to show
	const municipalities = searchQuery.trim() ? searchResults : listResults;
	const isLoading = municipalities === undefined;
	// Filter search results by state if both search and state filter active
	const filteredMunicipalities = useMemo(() => {
		if (!municipalities) return [];
		if (searchQuery.trim() && selectedState) {
			return municipalities.filter((m) => m.state === selectedState);
		}
		return municipalities;
	}, [municipalities, searchQuery, selectedState]);
	// Get unique states from results for showing active filters
	const availableStates = useMemo(() => {
		if (!municipalitiesWithStats) return [];
		return municipalitiesWithStats.map((group) => group.state).sort();
	}, [municipalitiesWithStats]);
	const clearFilters = () => {
		setSearchQuery("");
		setSelectedState("");
	};
	const hasActiveFilters = searchQuery.trim() || selectedState;
	return {
		searchQuery,
		setSearchQuery,
		selectedState,
		setSelectedState,
		isCoverageRequestOpen,
		setIsCoverageRequestOpen,
		publicAuth,
		meetingCounts,
		isLoading,
		filteredMunicipalities,
		availableStates,
		clearFilters,
		hasActiveFilters,
	};
}

export type ExploreView = ReturnType<typeof useExploreData>;
