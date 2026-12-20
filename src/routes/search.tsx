import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CoverageRequestDialog } from "@/components/CoverageRequestDialog";
import {
	type PublicSummaryResult,
	PublicSummaryResultCard,
} from "@/components/PublicSummaryResultCard";
import { SearchHeader } from "@/components/search/SearchHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useRead } from "@/lib/data";
import { usePublicAuthState } from "@/lib/publicAuth";
import { canonicalLink } from "@/lib/seo";
import { api } from "../../server/api";
export const Route = createFileRoute("/search")({
	validateSearch: (search: Record<string, unknown>) => ({
		q: typeof search.q === "string" && search.q.trim() ? search.q : undefined,
	}),
	head: () => ({
		meta: [
			{ title: "Search Meeting Summaries | Civic Observatory" },
			{
				name: "description",
				content:
					"Search public local government meeting summaries by municipality, meeting title, topic, and summary text.",
			},
			{
				property: "og:title",
				content: "Search Meeting Summaries | Civic Observatory",
			},
			{
				property: "og:description",
				content:
					"Search public local government meeting summaries by municipality, meeting title, topic, and summary text.",
			},
			{ property: "og:type", content: "website" },
			{ name: "twitter:card", content: "summary" },
		],
		links: [canonicalLink("/search")],
	}),
	component: SearchPage,
});
function SearchPage() {
	const search = Route.useSearch();
	const [query, setQuery] = useState(search.q ?? "");
	const [isCoverageRequestOpen, setIsCoverageRequestOpen] = useState(false);
	const publicAuth = usePublicAuthState();
	const trimmedQuery = query.trim();
	const results = useRead(
		api.functions.summaries.queries.searchPublicSummaries,
		{
			query: trimmedQuery || undefined,
			limit: trimmedQuery ? 30 : 12,
		},
	) as PublicSummaryResult[] | undefined;
	return (
		<div className="min-h-screen bg-background">
			<SearchHeader query={query} setQuery={setQuery} />

			<section className="container mx-auto px-4 py-8">
				{results === undefined ? (
					<div className="space-y-3">
						<SearchResultSkeleton />
						<SearchResultSkeleton />
						<SearchResultSkeleton />
					</div>
				) : results.length === 0 ? (
					<div className="rounded-lg border border-border p-8 text-center">
						<p className="font-medium text-foreground">
							No public results found
						</p>
						<p className="mt-2 text-sm text-muted-foreground">
							Try a broader topic or browse the topic feeds.
						</p>
						<Button
							type="button"
							className="mt-5"
							onClick={() => setIsCoverageRequestOpen(true)}
						>
							Request coverage
						</Button>
					</div>
				) : (
					<div className="space-y-4">
						<p className="text-sm text-muted-foreground">
							{results.length} public{" "}
							{results.length === 1 ? "result" : "results"}
							{trimmedQuery ? ` for "${trimmedQuery}"` : ""}
						</p>
						{results.map((result) => (
							<PublicSummaryResultCard
								key={result.summaryId}
								result={result}
								userId={publicAuth.userId}
							/>
						))}
					</div>
				)}
			</section>
			<CoverageRequestDialog
				open={isCoverageRequestOpen}
				onOpenChange={setIsCoverageRequestOpen}
				defaultMunicipalityName={query}
				auth={{
					userEmail: publicAuth.userEmail,
					isAuthenticated: publicAuth.isAuthenticated,
					isLoading: publicAuth.isLoading,
				}}
			/>
		</div>
	);
}
function SearchResultSkeleton() {
	return (
		<div className="rounded-lg border border-border p-5">
			<div className="space-y-3">
				<Skeleton className="h-4 w-44" />
				<Skeleton className="h-6 w-2/3" />
				<Skeleton className="h-4 w-full" />
				<Skeleton className="h-4 w-4/5" />
			</div>
		</div>
	);
}
