import { Server } from "lucide-react";
import { Card } from "@/components/ui/card";

import type { AdminDashboardView } from "./useMunicipalityTotals";

export function ScraperStatsCard({ view }: { view: AdminDashboardView }) {
	const { scrapeStats } = view;
	return (
		<Card className="p-6">
			<div className="flex items-center gap-3 mb-4">
				<Server className="h-5 w-5 text-primary" />
				<h2 className="font-display text-lg font-semibold text-foreground">
					Scrapers (24h)
				</h2>
			</div>
			<div className="space-y-4">
				<div className="flex justify-between items-center">
					<span className="text-muted-foreground">Jobs run</span>
					<span className="text-xl font-bold text-foreground">
						{scrapeStats?.total ?? 0}
					</span>
				</div>
				<div className="flex justify-between items-center">
					<span className="text-muted-foreground">Completed</span>
					<span className="text-xl font-bold text-emerald-400">
						{scrapeStats?.completed ?? 0}
					</span>
				</div>
				<div className="flex justify-between items-center">
					<span className="text-muted-foreground">Failed</span>
					<span className="text-xl font-bold text-red-400">
						{scrapeStats?.failed ?? 0}
					</span>
				</div>
			</div>
		</Card>
	);
}
