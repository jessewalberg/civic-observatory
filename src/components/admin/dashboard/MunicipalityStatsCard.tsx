import { Building2 } from "lucide-react";
import { Card } from "@/components/ui/card";

import type { AdminDashboardView } from "./useMunicipalityTotals";

export function MunicipalityStatsCard({ view }: { view: AdminDashboardView }) {
	const { totalMunicipalities, activeMunicipalities, verifiedMunicipalities } =
		view;
	return (
		<Card className="p-6">
			<div className="flex items-center gap-3 mb-4">
				<Building2 className="h-5 w-5 text-primary" />
				<h2 className="font-display text-lg font-semibold text-foreground">
					Municipalities
				</h2>
			</div>
			<div className="space-y-4">
				<div className="flex justify-between items-center">
					<span className="text-muted-foreground">Total</span>
					<span className="text-xl font-bold text-foreground">
						{totalMunicipalities}
					</span>
				</div>
				<div className="flex justify-between items-center">
					<span className="text-muted-foreground">Active</span>
					<span className="text-xl font-bold text-emerald-400">
						{activeMunicipalities}
					</span>
				</div>
				<div className="flex justify-between items-center">
					<span className="text-muted-foreground">Verified</span>
					<span className="text-xl font-bold text-blue-400">
						{verifiedMunicipalities}
					</span>
				</div>
			</div>
		</Card>
	);
}
