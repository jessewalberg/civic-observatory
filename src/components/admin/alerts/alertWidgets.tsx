import type { ComponentType } from "react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { formatRelativeTime } from "./alertFormat";
import type { AlertStatus, DeliveryAlertRow } from "./alertTypes";

export function StatCard({
	label,
	value,
	icon: Icon,
	variant = "default",
}: {
	label: string;
	value: string | number;
	icon: ComponentType<{
		className?: string;
	}>;
	variant?: "default" | "success" | "destructive" | "warning" | "info";
}) {
	const iconColors = {
		default: "text-muted-foreground",
		success: "text-emerald-400",
		destructive: "text-red-400",
		warning: "text-amber-400",
		info: "text-blue-400",
	};
	return (
		<Card className="p-4">
			<div className="flex items-center gap-3 min-w-0">
				<Icon className={cn("h-5 w-5 flex-shrink-0", iconColors[variant])} />
				<div className="min-w-0">
					<p className="text-2xl font-bold text-foreground tabular-nums">
						{value}
					</p>
					<p className="text-xs text-muted-foreground truncate">{label}</p>
				</div>
			</div>
		</Card>
	);
}

export function DeliveryStatusBadge({ alert }: { alert: DeliveryAlertRow }) {
	if (alert.isExhausted) {
		return (
			<Badge variant="destructive" className="w-fit text-xs">
				exhausted
			</Badge>
		);
	}
	if (alert.isStaleQueued) {
		return (
			<Badge variant="destructive" className="w-fit text-xs">
				stale queued
			</Badge>
		);
	}
	if (alert.isRetrying) {
		return (
			<Badge variant="warning" className="w-fit text-xs">
				retrying
			</Badge>
		);
	}
	const variants: Record<
		AlertStatus,
		"success" | "destructive" | "warning" | "info" | "secondary"
	> = {
		pending: "warning",
		queued: "info",
		sent: "success",
		failed: "destructive",
		skipped: "secondary",
	};
	return (
		<Badge variant={variants[alert.status]} className="w-fit text-xs">
			{alert.status}
		</Badge>
	);
}

export function TimeLine({ label, value }: { label: string; value?: number }) {
	return (
		<div className="grid grid-cols-[72px_1fr] gap-2 text-muted-foreground">
			<span>{label}</span>
			<span className="text-foreground">{formatRelativeTime(value)}</span>
		</div>
	);
}
