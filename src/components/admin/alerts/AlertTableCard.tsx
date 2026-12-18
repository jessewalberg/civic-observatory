import { Card } from "@/components/ui/card";
import { AlertTable } from "./AlertTable";
import { AlertToolbar } from "./AlertToolbar";
import type { AlertsView } from "./useAlertDeliveryHealth";

export function AlertTableCard({
	view,
	health,
	filteredCount,
}: {
	view: AlertsView;
	health: NonNullable<AlertsView["health"]>;
	filteredCount: number;
}) {
	return (
		<Card>
			<AlertToolbar view={view} health={health} filteredCount={filteredCount} />
			<AlertTable health={health} />
		</Card>
	);
}
