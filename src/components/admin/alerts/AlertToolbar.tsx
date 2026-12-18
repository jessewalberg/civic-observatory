import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { formatRelativeTime } from "./alertFormat";
import type { DeliveryHealthFilter } from "./alertTypes";
import type { AlertsView } from "./useAlertDeliveryHealth";

export function AlertToolbar({
	view,
	health,
	filteredCount,
}: {
	view: AlertsView;
	health: NonNullable<AlertsView["health"]>;
	filteredCount: number;
}) {
	const { filter, setFilter } = view;
	return (
		<div className="p-4 border-b border-border flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
			<div>
				<h2 className="font-display text-xl font-semibold text-foreground">
					Recent Delivery Rows
				</h2>
				<p className="text-xs text-muted-foreground mt-1">
					{filteredCount} shown of {health.scannedAlertCount} inspected rows
					from recent and outstanding scans.
					{health.isScanCapped ? " One or more scan caps were reached." : ""}{" "}
					Generated {formatRelativeTime(health.generatedAt)}.
				</p>
			</div>
			<Select
				value={filter}
				onValueChange={(value) => setFilter(value as DeliveryHealthFilter)}
			>
				<SelectTrigger className="w-full md:w-[180px]">
					<SelectValue placeholder="Filter rows" />
				</SelectTrigger>
				<SelectContent>
					<SelectItem value="all">All Rows</SelectItem>
					<SelectItem value="failed">Failed</SelectItem>
					<SelectItem value="retrying">Retrying</SelectItem>
					<SelectItem value="stale_queued">Stale Queued</SelectItem>
					<SelectItem value="queued">Queued</SelectItem>
					<SelectItem value="pending">Pending</SelectItem>
				</SelectContent>
			</Select>
		</div>
	);
}
