import {
	Activity,
	Building2,
	CheckCircle2,
	Loader2,
	Server,
	XCircle,
} from "lucide-react";
import { StatCard } from "./scraperWidgets";

import type { ScrapersView } from "./useScraperDerivedStats";

export function ScrapersStatGrid({ view }: { view: ScrapersView }) {
	const {
		totalMunicipalities,
		activeMunicipalities,
		stats,
		runningJobs,
		successRate,
	} = view;
	return (
		<div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4 mb-8">
			<StatCard
				label="Municipalities"
				value={totalMunicipalities}
				icon={Building2}
			/>
			<StatCard
				label="Active Scrapers"
				value={activeMunicipalities}
				icon={Server}
				variant="info"
			/>
			<StatCard label="Jobs (24h)" value={stats?.total ?? 0} icon={Activity} />
			<StatCard
				label="Completed"
				value={stats?.completed ?? 0}
				icon={CheckCircle2}
				variant="success"
			/>
			<StatCard
				label="Failed"
				value={stats?.failed ?? 0}
				icon={XCircle}
				variant="destructive"
			/>
			<StatCard
				label="Running"
				value={runningJobs?.length ?? 0}
				icon={Loader2}
				variant="info"
			/>
			<StatCard
				label="Success Rate"
				value={`${successRate}%`}
				icon={CheckCircle2}
				variant={
					successRate >= 80
						? "success"
						: successRate >= 50
							? "warning"
							: "destructive"
				}
			/>
			<StatCard
				label="Meetings Found"
				value={stats?.meetingsFound ?? 0}
				icon={Building2}
			/>
		</div>
	);
}
