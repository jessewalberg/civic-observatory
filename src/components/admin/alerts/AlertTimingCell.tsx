import { TableCell } from "@/components/ui/table";
import { TimeLine } from "./alertWidgets";
import type { AlertsView } from "./useAlertDeliveryHealth";

export function AlertTimingCell({
	alert,
}: {
	alert: NonNullable<AlertsView["health"]>["alerts"][number];
}) {
	return (
		<TableCell>
			<div className="flex flex-col gap-0.5 text-xs">
				<TimeLine label="Created" value={alert.createdAt} />
				<TimeLine label="Scheduled" value={alert.scheduledFor} />
				<TimeLine label="Last try" value={alert.lastDeliveryAttemptAt} />
				<TimeLine label="Next try" value={alert.nextDeliveryAttemptAt} />
				{alert.sentAt && <TimeLine label="Sent" value={alert.sentAt} />}
			</div>
		</TableCell>
	);
}
