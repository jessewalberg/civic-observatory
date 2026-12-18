import { Link } from "@tanstack/react-router";
import { ArrowLeft, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AlertsView } from "./useAlertDeliveryHealth";

export function AlertsHeader({
	health,
	scanWindowDays,
}: {
	health: NonNullable<AlertsView["health"]>;
	scanWindowDays: number;
}) {
	return (
		<div className="mb-8">
			<div className="flex items-center gap-3 mb-2">
				<Link to="/admin">
					<Button variant="ghost" size="sm">
						<ArrowLeft className="h-4 w-4 mr-1.5" />
						Admin
					</Button>
				</Link>
			</div>
			<div className="flex items-center gap-3 mb-2">
				<div className="rounded-full bg-primary/10 p-2">
					<Bell className="h-5 w-5 text-primary" />
				</div>
				<h1 className="font-display text-3xl font-bold text-foreground">
					Alert Delivery Health
				</h1>
			</div>
			<p className="text-muted-foreground">
				Email alert queue, retry, and failure state across active delivery rows.
			</p>
			<p className="text-xs text-muted-foreground mt-2">
				Counts inspect up to {health.scanLimit} alert rows from the last{" "}
				{scanWindowDays} days, plus up to {health.outstandingScanLimit} oldest
				pending, queued, and failed rows.
			</p>
		</div>
	);
}
