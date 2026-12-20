import {
	AlertCircle,
	Bell,
	Clock,
	Inbox,
	RefreshCw,
	Send,
	XCircle,
} from "lucide-react";
import { StatCard } from "./alertWidgets";
import type { AlertsView } from "./useAlertDeliveryHealth";

export function AlertStatGrid({
	health,
}: {
	health: NonNullable<AlertsView["health"]>;
}) {
	return (
		<div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9 gap-4 mb-8">
			<StatCard label="Total" value={health.counts.total} icon={Bell} />
			<StatCard
				label="Pending"
				value={health.counts.pending}
				icon={Inbox}
				variant="warning"
			/>
			<StatCard
				label="Queued"
				value={health.counts.queued}
				icon={Clock}
				variant="info"
			/>
			<StatCard
				label="Stale Queued"
				value={health.counts.staleQueued}
				icon={AlertCircle}
				variant={health.counts.staleQueued > 0 ? "destructive" : "default"}
			/>
			<StatCard
				label="Sent"
				value={health.counts.sent}
				icon={Send}
				variant="success"
			/>
			<StatCard
				label="Failed"
				value={health.counts.failed}
				icon={XCircle}
				variant={health.counts.failed > 0 ? "destructive" : "default"}
			/>
			<StatCard
				label="Retryable"
				value={health.counts.retryable}
				icon={RefreshCw}
				variant={health.counts.retryable > 0 ? "warning" : "default"}
			/>
			<StatCard
				label="Permanent"
				value={health.counts.permanent}
				icon={XCircle}
				variant={health.counts.permanent > 0 ? "destructive" : "default"}
			/>
			<StatCard
				label="Exhausted"
				value={health.counts.exhausted}
				icon={AlertCircle}
				variant={health.counts.exhausted > 0 ? "destructive" : "default"}
			/>
		</div>
	);
}
