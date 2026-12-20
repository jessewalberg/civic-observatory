import { TrendingUp } from "lucide-react";
import { Card } from "@/components/ui/card";

import type { AdminDashboardView } from "./useMunicipalityTotals";

export function UserActivityCard({ view }: { view: AdminDashboardView }) {
	const { userStats } = view;
	return (
		<Card className="p-6">
			<div className="flex items-center gap-3 mb-4">
				<TrendingUp className="h-5 w-5 text-primary" />
				<h2 className="font-display text-lg font-semibold text-foreground">
					User Activity (7 days)
				</h2>
			</div>
			<div className="space-y-4">
				<div className="flex justify-between items-center">
					<span className="text-muted-foreground">New signups</span>
					<span className="text-xl font-bold text-foreground">
						{userStats?.newUsersThisWeek ?? 0}
					</span>
				</div>
				<div className="flex justify-between items-center">
					<span className="text-muted-foreground">Active users</span>
					<span className="text-xl font-bold text-foreground">
						{userStats?.activeUsersThisWeek ?? 0}
					</span>
				</div>
				<div className="flex justify-between items-center">
					<span className="text-muted-foreground">Conversion rate</span>
					<span className="text-xl font-bold text-foreground">
						{userStats && userStats.totalUsers > 0
							? Math.round((userStats.proUsers / userStats.totalUsers) * 100)
							: 0}
						%
					</span>
				</div>
			</div>
		</Card>
	);
}
