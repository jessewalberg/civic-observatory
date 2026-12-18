import { Card } from "@/components/ui/card";

export function MetricCard({
	label,
	value,
}: {
	label: string;
	value: string | number;
}) {
	return (
		<Card className="p-3">
			<div className="text-xl font-semibold text-foreground">{value}</div>
			<div className="text-xs text-muted-foreground">{label}</div>
		</Card>
	);
}
