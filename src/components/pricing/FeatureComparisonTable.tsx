import { Check, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { featureComparison } from "./pricingData";

export function FeatureComparisonTable() {
	return (
		<div className="mb-16">
			<h2 className="font-display text-2xl font-bold text-foreground text-center mb-8">
				Feature Comparison
			</h2>
			<Card className="overflow-hidden">
				<div className="overflow-x-auto">
					<table className="w-full">
						<thead>
							<tr className="border-b bg-muted/50">
								<th className="text-left p-4 font-medium text-foreground">
									Feature
								</th>
								<th className="text-center p-4 font-medium text-foreground">
									Free
								</th>
								<th className="text-center p-4 font-medium text-foreground">
									<span className="inline-flex items-center gap-1">
										Pro
										<Badge className="ml-1 bg-primary text-primary-foreground text-[10px] px-1.5">
											Popular
										</Badge>
									</span>
								</th>
								<th className="text-center p-4 font-medium text-muted-foreground">
									Enterprise
								</th>
							</tr>
						</thead>
						<tbody>
							{featureComparison.map((row, index) => (
								<tr
									key={row.feature}
									className={cn(
										"border-b last:border-b-0",
										index % 2 === 0 && "bg-muted/20",
									)}
								>
									<td className="p-4 text-sm text-foreground">{row.feature}</td>
									<td className="p-4 text-center">
										<FeatureValue value={row.free} />
									</td>
									<td className="p-4 text-center bg-primary/5">
										<FeatureValue value={row.pro} highlighted />
									</td>
									<td className="p-4 text-center">
										<FeatureValue value={row.enterprise ?? true} muted />
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</Card>
		</div>
	);
}

function FeatureValue({
	value,
	highlighted,
	muted,
}: {
	value: boolean | string;
	highlighted?: boolean;
	muted?: boolean;
}) {
	if (typeof value === "boolean") {
		return value ? (
			<Check
				className={cn(
					"h-5 w-5 mx-auto",
					highlighted
						? "text-primary"
						: muted
							? "text-muted-foreground"
							: "text-emerald-500",
				)}
			/>
		) : (
			<X className="h-5 w-5 mx-auto text-muted-foreground/50" />
		);
	}
	return (
		<span
			className={cn(
				"text-sm",
				highlighted
					? "text-primary font-medium"
					: muted
						? "text-muted-foreground"
						: "text-foreground",
			)}
		>
			{value}
		</span>
	);
}
