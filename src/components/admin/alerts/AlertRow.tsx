import { Badge } from "@/components/ui/badge";
import { TableCell, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { AlertDeliveryCells } from "./AlertDeliveryCells";
import { AlertTimingCell } from "./AlertTimingCell";
import { formatTimestamp } from "./alertFormat";
import { DeliveryStatusBadge } from "./alertWidgets";
import type { AlertsView } from "./useAlertDeliveryHealth";

export function AlertRow({
	alert,
}: {
	alert: NonNullable<AlertsView["health"]>["alerts"][number];
}) {
	return (
		<TableRow
			className={cn(
				alert.status === "failed" && "bg-red-500/5",
				alert.isStaleQueued && "bg-amber-500/5",
			)}
		>
			<TableCell>
				<div className="flex flex-col gap-1">
					<DeliveryStatusBadge alert={alert} />
					{alert.deliveryFailureKind && (
						<Badge variant="outline" className="w-fit text-xs">
							{alert.deliveryFailureKind}
						</Badge>
					)}
				</div>
			</TableCell>
			<TableCell>
				<div className="flex flex-col">
					<span className="font-medium text-foreground">
						{alert.userName ?? alert.userEmail}
					</span>
					<span className="text-xs text-muted-foreground">
						{alert.userEmail}
					</span>
				</div>
			</TableCell>
			<TableCell className="max-w-[260px]">
				<div className="flex flex-col">
					<span className="font-medium text-foreground truncate">
						{alert.meetingTitle}
					</span>
					<span className="text-xs text-muted-foreground">
						{alert.municipalityName}
						{alert.municipalityState ? `, ${alert.municipalityState}` : ""}
					</span>
					<span className="text-xs text-muted-foreground">
						{formatTimestamp(alert.meetingDate)}
					</span>
				</div>
			</TableCell>
			<TableCell>
				<div className="flex flex-col">
					<span className="font-medium text-foreground">
						{alert.deliveryAttemptCount}
					</span>
					<span className="text-xs text-muted-foreground">
						{alert.alertFrequency ?? "unknown"}
					</span>
				</div>
			</TableCell>
			<AlertTimingCell alert={alert} />
			<AlertDeliveryCells alert={alert} />
		</TableRow>
	);
}
