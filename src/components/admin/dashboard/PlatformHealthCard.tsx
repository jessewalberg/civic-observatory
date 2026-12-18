import { Clock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { HealthMetric } from "./adminWidgets";

import type { AdminDashboardView } from "./useMunicipalityTotals";

export function PlatformHealthCard({ view }: { view: AdminDashboardView }) {
	const { scrapeStats, activeMunicipalities, totalMunicipalities, userStats } =
		view;
	return (
		<Card className="p-6">
			<div className="flex items-center gap-3 mb-4">
				<Clock className="h-5 w-5 text-primary" />
				<h2 className="font-display text-lg font-semibold text-foreground">
					Platform Health
				</h2>
			</div>
			<div className="grid grid-cols-2 md:grid-cols-4 gap-6">
				<HealthMetric
					label="Scraper Success Rate"
					value={
						scrapeStats && scrapeStats.total > 0
							? Math.round((scrapeStats.completed / scrapeStats.total) * 100)
							: 100
					}
					suffix="%"
					status={
						scrapeStats && scrapeStats.total > 0
							? scrapeStats.completed / scrapeStats.total >= 0.8
								? "good"
								: scrapeStats.completed / scrapeStats.total >= 0.5
									? "warning"
									: "bad"
							: "good"
					}
				/>
				<HealthMetric
					label="Meetings Found (24h)"
					value={scrapeStats?.meetingsFound ?? 0}
					status="good"
				/>
				<HealthMetric
					label="Active Municipalities"
					value={Math.round(
						(activeMunicipalities / Math.max(totalMunicipalities, 1)) * 100,
					)}
					suffix="%"
					status={
						activeMunicipalities / Math.max(totalMunicipalities, 1) >= 0.8
							? "good"
							: "warning"
					}
				/>
				<HealthMetric
					label="User Growth (7d)"
					value={userStats?.newUsersThisWeek ?? 0}
					prefix="+"
					status="good"
				/>
			</div>
		</Card>
	);
}
