import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyFeed } from "./EmptyFeed";
import { FeedItem } from "./FeedItem";
import type { DashboardView } from "./useMarkAllRead";

export function DashboardFeedCard({
	view,
	feed,
}: {
	view: DashboardView;
	feed: NonNullable<DashboardView["feed"]>;
}) {
	const { markAsRead } = view;
	return (
		<Card>
			<div className="p-4 border-b border-border flex items-center justify-between">
				<h2 className="font-display text-lg font-semibold text-foreground">
					Recent Updates
				</h2>
				<a href="/dashboard/subscriptions">
					<Button variant="ghost" size="sm">
						Manage Subscriptions
					</Button>
				</a>
			</div>

			{feed.length === 0 ? (
				<EmptyFeed />
			) : (
				<div className="divide-y divide-border">
					{feed.map((item) => (
						<FeedItem key={item._id} item={item} onMarkRead={markAsRead} />
					))}
				</div>
			)}
		</Card>
	);
}
