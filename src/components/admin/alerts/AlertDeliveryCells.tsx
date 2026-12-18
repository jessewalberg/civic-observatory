import { TableCell } from "@/components/ui/table";
import { truncateMiddle } from "./alertFormat";
import type { AlertsView } from "./useAlertDeliveryHealth";

export function AlertDeliveryCells({
	alert,
}: {
	alert: NonNullable<AlertsView["health"]>["alerts"][number];
}) {
	return (
		<>
			<TableCell className="max-w-[220px]">
				<div className="flex flex-col gap-1 text-xs">
					<span className="font-mono text-muted-foreground truncate">
						{alert.deliveryKey
							? truncateMiddle(alert.deliveryKey, 34)
							: "No delivery key"}
					</span>
					<span className="font-mono text-muted-foreground truncate">
						{alert.providerMessageId
							? truncateMiddle(alert.providerMessageId, 34)
							: "No provider id"}
					</span>
				</div>
			</TableCell>
			<TableCell className="max-w-[280px] whitespace-normal">
				{alert.deliveryError ? (
					<p className="text-xs font-mono text-red-400 leading-relaxed">
						{alert.deliveryError}
					</p>
				) : (
					<span className="text-xs text-muted-foreground">No error</span>
				)}
			</TableCell>
		</>
	);
}
