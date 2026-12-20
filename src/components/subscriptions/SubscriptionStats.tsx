import { Card } from "@/components/ui/card";
import type { SubscriptionsView } from "./useSubscriptionActions";

export function SubscriptionStats({
	view,
	user,
}: {
	view: SubscriptionsView;
	user: NonNullable<SubscriptionsView["user"]>;
}) {
	const { subscriptionCount } = view;
	return (
		<div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
			<Card className="p-4">
				<p className="text-2xl font-bold text-foreground">
					{subscriptionCount?.total ?? 0}
				</p>
				<p className="text-xs text-muted-foreground">Total Subscriptions</p>
			</Card>
			<Card className="p-4">
				<p className="text-2xl font-bold text-foreground">
					{subscriptionCount?.active ?? 0}
				</p>
				<p className="text-xs text-muted-foreground">Active</p>
			</Card>
			<Card className="p-4 hidden sm:block">
				<p className="text-2xl font-bold text-foreground">
					{user.tier === "pro"
						? "Unlimited"
						: `${5 - (subscriptionCount?.total ?? 0)}`}
				</p>
				<p className="text-xs text-muted-foreground">Remaining</p>
			</Card>
		</div>
	);
}
