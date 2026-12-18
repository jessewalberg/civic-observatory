import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { TopicBadge } from "@/components/TopicBadge";
import { Button } from "@/components/ui/button";
import { type getPublicTopicFeed, PUBLIC_TOPIC_FEEDS } from "@/lib/topicFeeds";

export function TopicHeader({
	feed,
}: {
	feed: NonNullable<ReturnType<typeof getPublicTopicFeed>>;
}) {
	return (
		<section className="border-b border-border bg-surface/50">
			<div className="container mx-auto px-4 py-10">
				<div className="max-w-3xl space-y-4">
					<Link to="/search" search={{ q: undefined }} className="inline-flex">
						<Button variant="ghost" size="sm">
							<ArrowLeft className="mr-2 h-4 w-4" />
							Search
						</Button>
					</Link>
					<div className="flex flex-wrap items-center gap-3">
						<TopicBadge topic={feed.topic} />
						<h1 className="font-display text-4xl font-bold text-foreground">
							{feed.label} Meeting Summaries
						</h1>
					</div>
					<p className="text-muted-foreground">{feed.description}</p>
					<div className="flex flex-wrap gap-2">
						{PUBLIC_TOPIC_FEEDS.filter((item) => item.slug !== feed.slug).map(
							(item) => (
								<Link
									key={item.slug}
									to="/topics/$topic"
									params={{ topic: item.slug }}
								>
									<Button variant="outline" size="sm">
										{item.label}
									</Button>
								</Link>
							),
						)}
					</div>
				</div>
			</div>
		</section>
	);
}
