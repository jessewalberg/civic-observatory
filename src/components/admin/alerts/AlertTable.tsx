import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { AlertRow } from "./AlertRow";
import type { AlertsView } from "./useAlertDeliveryHealth";

export function AlertTable({
	health,
}: {
	health: NonNullable<AlertsView["health"]>;
}) {
	return (
		<div className="max-h-[680px] overflow-y-auto">
			<Table className="min-w-[1120px]">
				<TableHeader>
					<TableRow>
						<TableHead>Status</TableHead>
						<TableHead>User</TableHead>
						<TableHead>Meeting</TableHead>
						<TableHead>Attempts</TableHead>
						<TableHead>Timing</TableHead>
						<TableHead>Delivery</TableHead>
						<TableHead>Error</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{health.alerts.map((alert) => (
						<AlertRow key={alert._id} alert={alert} />
					))}
					{health.alerts.length === 0 && (
						<TableRow>
							<TableCell
								colSpan={7}
								className="text-center py-10 text-muted-foreground"
							>
								No alert delivery rows match this filter.
							</TableCell>
						</TableRow>
					)}
				</TableBody>
			</Table>
		</div>
	);
}
