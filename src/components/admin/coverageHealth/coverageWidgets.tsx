import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { Card } from "@/components/ui/card";
import { TableHead } from "@/components/ui/table";
import type { CoverageDashboardSort } from "@/lib/coverageDashboard";
import { cn } from "@/lib/utils";

export function SortableHead({
	label,
	sortKey,
	sort,
	onSort,
}: {
	label: string;
	sortKey: CoverageDashboardSort["key"];
	sort: CoverageDashboardSort;
	onSort: (key: CoverageDashboardSort["key"]) => void;
}) {
	const isActive = sort.key === sortKey;
	const Icon = !isActive
		? ArrowUpDown
		: sort.direction === "asc"
			? ArrowUp
			: ArrowDown;
	const ariaSort = isActive
		? sort.direction === "asc"
			? "ascending"
			: "descending"
		: "none";
	return (
		<TableHead aria-sort={ariaSort}>
			<button
				type="button"
				className="inline-flex h-8 items-center gap-1.5 rounded-md px-1 text-left text-xs font-medium text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
				onClick={() => onSort(sortKey)}
			>
				{label}
				<Icon
					className={cn(
						"h-3.5 w-3.5",
						isActive ? "text-primary" : "text-muted-foreground",
					)}
				/>
			</button>
		</TableHead>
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

export function MetricLine({ label, value }: { label: string; value: number }) {
	return (
		<div className="flex items-center justify-between gap-3 text-xs">
			<span className="text-muted-foreground">{label}</span>
			<span
				className={cn(
					"font-medium",
					value === 100
						? "text-emerald-400"
						: value >= 50
							? "text-amber-400"
							: "text-red-400",
				)}
			>
				{value}%
			</span>
		</div>
	);
}
