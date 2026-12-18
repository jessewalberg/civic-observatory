import { Card } from "@/components/ui/card";
import { SubscriptionEmptyState } from "./SubscriptionEmptyState";
import { SubscriptionTable } from "./SubscriptionTable";
import type { SubscriptionsView } from "./useSubscriptionActions";

export function SubscriptionListCard({
	view,
	subscriptions,
}: {
	view: SubscriptionsView;
	subscriptions: NonNullable<SubscriptionsView["subscriptions"]>;
}) {
	return (
		<Card>
			<div className="p-4 border-b border-border">
				<h2 className="font-display text-lg font-semibold text-foreground">
					Your Subscriptions
				</h2>
			</div>
			{subscriptions.length === 0 ? (
				<SubscriptionEmptyState />
			) : (
				<SubscriptionTable view={view} subscriptions={subscriptions} />
			)}
		</Card>
	);
}
