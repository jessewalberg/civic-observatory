import {
	AlertCircle,
	BarChart3,
	CheckCircle2,
	Clock,
	FileText,
	Loader2,
	PauseCircle,
	Search,
	Shield,
} from "lucide-react";
import { StatCard } from "./coverageWidgets";

import type { CoverageDashboardView } from "./useCoverageDashboard";

export function CoverageStatGrid({ view }: { view: CoverageDashboardView }) {
	const { stats } = view;
	return (
		<div className="grid grid-cols-2 md:grid-cols-5 lg:grid-cols-10 gap-4 mb-6">
			<StatCard label="Total" value={stats.total} icon={BarChart3} />
			<StatCard
				label="Active"
				value={stats.active}
				icon={CheckCircle2}
				variant="success"
			/>
			<StatCard
				label="Inactive"
				value={stats.inactive}
				icon={PauseCircle}
				variant={stats.inactive > 0 ? "warning" : "success"}
			/>
			<StatCard
				label="Verified"
				value={stats.verified}
				icon={Shield}
				variant="info"
			/>
			<StatCard
				label="Live"
				value={stats.live}
				icon={CheckCircle2}
				variant="success"
			/>
			<StatCard
				label="Stale"
				value={stats.stale}
				icon={Clock}
				variant="warning"
			/>
			<StatCard
				label="Broken"
				value={stats.broken}
				icon={AlertCircle}
				variant="destructive"
			/>
			<StatCard
				label="Pending"
				value={stats.pending}
				icon={Loader2}
				variant="info"
			/>
			<StatCard
				label="Never Probed"
				value={stats.neverProbed}
				icon={Search}
				variant="warning"
			/>
			<StatCard
				label="Failures"
				value={stats.withFailures}
				icon={AlertCircle}
				variant={stats.withFailures > 0 ? "destructive" : "success"}
			/>
			<StatCard
				label="Coverage Gaps"
				value={stats.coverageAttention}
				icon={FileText}
				variant={stats.coverageAttention > 0 ? "warning" : "success"}
			/>
		</div>
	);
}
