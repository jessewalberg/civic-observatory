import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { formatValidationCheckStatus } from "./scraperFormat";

export function StatCard({
	label,
	value,
	icon: Icon,
	variant = "default",
}: {
	label: string;
	value: string | number;
	icon: React.ComponentType<{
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
			<div className="flex items-center gap-3">
				<Icon className={cn("h-5 w-5", iconColors[variant])} />
				<div>
					<p className="text-2xl font-bold text-foreground">{value}</p>
					<p className="text-xs text-muted-foreground">{label}</p>
				</div>
			</div>
		</Card>
	);
}

export function MiniStat({
	label,
	value,
}: {
	label: string;
	value: string | number;
}) {
	return (
		<div className="rounded-md border border-border p-3">
			<p className="text-lg font-semibold text-foreground">{value}</p>
			<p className="text-xs text-muted-foreground">{label}</p>
		</div>
	);
}

export function StatusBadge({ status }: { status: string }) {
	const variants: Record<
		string,
		"success" | "destructive" | "warning" | "info" | "secondary"
	> = {
		completed: "success",
		passed: "success",
		success: "success",
		failed: "destructive",
		partial: "warning",
		running: "info",
		pending: "secondary",
	};
	return (
		<Badge variant={variants[status] ?? "secondary"} className="text-xs">
			{status}
		</Badge>
	);
}

export function ValidationCheckBadge({ status }: { status: string }) {
	const variants: Record<
		string,
		"success" | "destructive" | "warning" | "info" | "secondary"
	> = {
		pass: "success",
		warning: "warning",
		fail: "destructive",
		not_applicable: "secondary",
	};
	return (
		<Badge variant={variants[status] ?? "secondary"} className="text-xs">
			{formatValidationCheckStatus(status)}
		</Badge>
	);
}
