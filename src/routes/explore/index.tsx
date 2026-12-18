import { createFileRoute } from "@tanstack/react-router";
import { CoverageRequestDialog } from "@/components/CoverageRequestDialog";
import { ExploreEmptyState } from "@/components/explore/ExploreEmptyState";
import { ExploreFilterBar } from "@/components/explore/ExploreFilterBar";
import { ExploreHeader } from "@/components/explore/ExploreHeader";
import { ExploreLoadingGrid } from "@/components/explore/ExploreLoadingGrid";
import { ExploreMunicipalityGrid } from "@/components/explore/ExploreMunicipalityGrid";
import { ExploreResultCount } from "@/components/explore/ExploreResultCount";
import { ExploreStateChips } from "@/components/explore/ExploreStateChips";
import { useExploreData } from "@/components/explore/useExploreData";
import { ExploreSkeleton } from "@/components/skeletons";
import { canonicalLink } from "@/lib/seo";

export const Route = createFileRoute("/explore/")({
	component: ExplorePage,
	pendingComponent: ExploreSkeleton,
	head: () => ({
		meta: [
			{ title: "Explore Municipalities | Civic Observatory" },
			{
				name: "description",
				content:
					"Browse and search local governments across the United States. Find meeting summaries from city councils, school boards, and planning commissions.",
			},
			{
				property: "og:title",
				content: "Explore Municipalities | Civic Observatory",
			},
			{
				property: "og:description",
				content:
					"Browse and search local governments across the United States. Find meeting summaries from city councils, school boards, and planning commissions.",
			},
			{ property: "og:type", content: "website" },
			{ name: "twitter:card", content: "summary" },
			{
				name: "twitter:title",
				content: "Explore Municipalities | Civic Observatory",
			},
			{
				name: "twitter:description",
				content:
					"Browse and search local governments across the United States. Find meeting summaries.",
			},
		],
		links: [canonicalLink("/explore")],
	}),
});
function ExplorePage() {
	const view = useExploreData();
	const {
		searchQuery,
		selectedState,
		isCoverageRequestOpen,
		setIsCoverageRequestOpen,
		publicAuth,
		isLoading,
		filteredMunicipalities,
		availableStates,
	} = view;
	return (
		<div className="min-h-screen bg-background">
			{/* Header */}
			<ExploreHeader />

			{/* Filters */}
			<ExploreFilterBar view={view} />

			{/* Results */}
			<div className="container mx-auto px-4 py-8">
				{/* State Filter Chips */}
				{availableStates.length > 0 && !searchQuery.trim() && (
					<ExploreStateChips view={view} />
				)}

				{/* Results count */}
				{!isLoading && <ExploreResultCount view={view} />}

				{/* Loading State */}
				{isLoading && <ExploreLoadingGrid />}

				{/* Empty State */}
				{!isLoading && filteredMunicipalities.length === 0 && (
					<ExploreEmptyState view={view} />
				)}

				{/* Municipality Grid */}
				{!isLoading && filteredMunicipalities.length > 0 && (
					<ExploreMunicipalityGrid view={view} />
				)}
			</div>
			<CoverageRequestDialog
				open={isCoverageRequestOpen}
				onOpenChange={setIsCoverageRequestOpen}
				defaultMunicipalityName={searchQuery}
				defaultState={selectedState}
				auth={{
					userEmail: publicAuth.userEmail,
					isAuthenticated: publicAuth.isAuthenticated,
					isLoading: publicAuth.isLoading,
				}}
			/>
		</div>
	);
}
