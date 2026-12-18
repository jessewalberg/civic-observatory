import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import {
	type PublicSummaryResult,
	PublicSummaryResultCard,
} from "@/components/PublicSummaryResultCard";
import { TopicHeader } from "@/components/topics/TopicHeader";
import { TopicNotFound } from "@/components/topics/TopicNotFound";
import { Skeleton } from "@/components/ui/skeleton";
import { useRead } from "@/lib/data";
import { usePublicAuthState } from "@/lib/publicAuth";
import { canonicalLink, NOINDEX_ROBOTS } from "@/lib/seo";
import { getPublicTopicFeed } from "@/lib/topicFeeds";
import { api } from "../../../server/api";
export const Route = createFileRoute("/topics/$topic")({
	head: ({ params }) => {
		const feed = getPublicTopicFeed(params.topic);
		if (!feed) {
			return {
				meta: [
					{ title: "Topic Not Found | Civic Observatory" },
					{ name: "robots", content: NOINDEX_ROBOTS },
				],
			};
		}
		const title = `${feed.label} Meeting Summaries | Civic Observatory`;
		return {
			meta: [
				{ title },
				{ name: "description", content: feed.description },
				{ property: "og:title", content: title },
				{ property: "og:description", content: feed.description },
				{ property: "og:type", content: "website" },
				{ name: "twitter:card", content: "summary" },
			],
			links: [canonicalLink(`/topics/${feed.slug}`)],
		};
	},
	component: TopicFeedPage,
});
function TopicFeedPage() {
	const { topic } = Route.useParams();
	const feed = getPublicTopicFeed(topic);
	const publicAuth = usePublicAuthState();
	const defaultTopicFilters = useMemo(
		() => (feed ? [feed.subscriptionLabel] : []),
		[feed],
	);
	const results = useRead(
		api.functions.summaries.queries.listPublicTopicFeed,
		feed ? { topic: feed.slug, limit: 30 } : "skip",
	) as PublicSummaryResult[] | undefined;
	if (!feed) {
		return <TopicNotFound />;
	}
	return (
		<div className="min-h-screen bg-background">
			<TopicHeader feed={feed} />

			<section className="container mx-auto px-4 py-8">
				{results === undefined ? (
					<div className="space-y-3">
						<TopicResultSkeleton />
						<TopicResultSkeleton />
						<TopicResultSkeleton />
					</div>
				) : results.length === 0 ? (
					<div className="rounded-lg border border-border p-8 text-center">
						<p className="font-medium text-foreground">
							No public {feed.label.toLowerCase()} summaries yet
						</p>
						<p className="mt-2 text-sm text-muted-foreground">
							New summarized public meetings will appear here automatically.
						</p>
					</div>
				) : (
					<div className="space-y-4">
						<p className="text-sm text-muted-foreground">
							{results.length} public{" "}
							{results.length === 1 ? "result" : "results"}
						</p>
						{results.map((result) => (
							<PublicSummaryResultCard
								key={result.summaryId}
								result={result}
								userId={publicAuth.userId}
								defaultTopicFilters={defaultTopicFilters}
							/>
						))}
					</div>
				)}
			</section>
		</div>
	);
}
function TopicResultSkeleton() {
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
