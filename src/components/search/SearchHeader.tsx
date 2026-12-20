import { Link } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PUBLIC_TOPIC_FEEDS } from "@/lib/topicFeeds";
export function SearchHeader({
	query,
	setQuery,
}: {
	query: string;
	setQuery: (value: string) => void;
}) {
	return (
		<section className="border-b border-border bg-surface/50">
			<div className="container mx-auto px-4 py-10">
				<div className="max-w-3xl space-y-5">
					<h1 className="font-display text-4xl font-bold text-foreground">
						Search Meeting Summaries
					</h1>
					<div className="relative max-w-2xl">
						<Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
						<Input
							type="search"
							value={query}
							onChange={(event) => setQuery(event.target.value)}
							placeholder="Search housing, budget, city council, or a municipality"
							className="h-11 pl-9"
						/>
					</div>
					<div className="flex flex-wrap gap-2">
						{PUBLIC_TOPIC_FEEDS.map((feed) => (
							<Link
								key={feed.slug}
								to="/topics/$topic"
								params={{ topic: feed.slug }}
							>
								<Button variant="outline" size="sm">
									{feed.label}
								</Button>
							</Link>
						))}
					</div>
				</div>
			</div>
		</section>
	);
}
