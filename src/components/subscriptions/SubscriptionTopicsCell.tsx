import { Badge } from "@/components/ui/badge";
import { TableCell } from "@/components/ui/table";
import type { SubscriptionsView } from "./useSubscriptionActions";

export function SubscriptionTopicsCell({
	subscription,
}: {
	subscription: NonNullable<SubscriptionsView["subscriptions"]>[number];
}) {
	return (
		<TableCell>
			<div className="flex flex-wrap gap-1">
				{subscription.topicFilters && subscription.topicFilters.length > 0 ? (
					subscription.topicFilters.slice(0, 2).map((topic) => (
						<Badge key={topic} variant="secondary" className="text-xs">
							{topic}
						</Badge>
					))
				) : (
					<span className="text-xs text-muted-foreground">All topics</span>
				)}
				{subscription.topicFilters && subscription.topicFilters.length > 2 && (
					<Badge variant="outline" className="text-xs">
						+{subscription.topicFilters.length - 2}
					</Badge>
				)}
			</div>
		</TableCell>
	);
}
