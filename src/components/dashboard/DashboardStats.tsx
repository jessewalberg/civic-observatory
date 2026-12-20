import { UsageWidget } from "@/components/UsageWidget";
import { Card } from "@/components/ui/card";

import type { DashboardView } from "./useMarkAllRead";

export function DashboardStats({ view }: { view: DashboardView }) {
	const { displayUnreadCount, alertCounts, subscriptionCount } = view;
	return (
		<div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
			{/* Quick Stats */}
			<div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-4">
				<Card className="p-4">
					<p className="text-2xl font-bold text-foreground">
						{displayUnreadCount}
					</p>
					<p className="text-xs text-muted-foreground">Unread</p>
				</Card>
				<Card className="p-4">
					<p className="text-2xl font-bold text-foreground">
						{alertCounts?.sent ?? 0}
					</p>
					<p className="text-xs text-muted-foreground">Total Alerts</p>
				</Card>
				<Card className="p-4">
					<p className="text-2xl font-bold text-foreground">
						{subscriptionCount?.active ?? 0}
					</p>
					<p className="text-xs text-muted-foreground">Subscriptions</p>
				</Card>
			</div>

			{/* Usage Widget */}
			<UsageWidget />
		</div>
	);
}
