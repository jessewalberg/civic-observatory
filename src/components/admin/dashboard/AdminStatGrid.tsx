import { Crown, Shield, Users } from "lucide-react";
import { StatCard } from "./adminWidgets";

import type { AdminDashboardView } from "./useMunicipalityTotals";

export function AdminStatGrid({ view }: { view: AdminDashboardView }) {
	const { userStats } = view;
	return (
		<div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
			<StatCard
				label="Total Users"
				value={userStats?.totalUsers ?? 0}
				icon={Users}
			/>
			<StatCard
				label="Pro Users"
				value={userStats?.proUsers ?? 0}
				icon={Crown}
				variant="success"
			/>
			<StatCard
				label="Free Users"
				value={userStats?.freeUsers ?? 0}
				icon={Users}
				variant="info"
			/>
			<StatCard
				label="Admins"
				value={userStats?.adminUsers ?? 0}
				icon={Shield}
				variant="warning"
			/>
		</div>
	);
}
