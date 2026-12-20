import { Link } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function QuickLink({
	to,
	icon: Icon,
	label,
	description,
}: {
	to: string;
	icon: React.ComponentType<{
		className?: string;
	}>;
	label: string;
	description: string;
}) {
	return (
		<Link to={to}>
			<Card className="p-4 hover:bg-muted/50 transition-colors cursor-pointer">
				<div className="flex items-center gap-3">
					<div className="rounded-full bg-primary/10 p-2">
						<Icon className="h-4 w-4 text-primary" />
					</div>
					<div>
						<p className="font-medium text-foreground">{label}</p>
						<p className="text-xs text-muted-foreground">{description}</p>
					</div>
				</div>
			</Card>
		</Link>
	);
}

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

export function HealthMetric({
	label,
	value,
	prefix,
	suffix,
	status,
}: {
	label: string;
	value: number;
	prefix?: string;
	suffix?: string;
	status: "good" | "warning" | "bad";
}) {
	const statusColors = {
		good: "text-emerald-400",
		warning: "text-amber-400",
		bad: "text-red-400",
	};
	return (
		<div className="text-center">
			<p className={cn("text-3xl font-bold", statusColors[status])}>
				{prefix}
				{value}
				{suffix}
			</p>
			<p className="text-sm text-muted-foreground mt-1">{label}</p>
		</div>
	);
}
