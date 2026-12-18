import { CheckCircle2, Circle } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { getActivationFunnelSteps } from "@/lib/activationFlow";
import { cn } from "@/lib/utils";

export function ActivationProgress({
	steps,
}: {
	steps: ReturnType<typeof getActivationFunnelSteps>;
}) {
	return (
		<Card className="p-4">
			<div className="grid gap-3 sm:grid-cols-4">
				{steps.map((step) => (
					<div
						key={step.id}
						className={cn(
							"flex items-center gap-3 rounded-md border border-border p-3",
							step.status === "complete" && "border-primary/30 bg-primary/5",
							step.status === "current" && "border-primary bg-primary/10",
						)}
					>
						{step.status === "complete" ? (
							<CheckCircle2 className="h-5 w-5 text-primary" />
						) : (
							<Circle
								className={cn(
									"h-5 w-5",
									step.status === "current"
										? "text-primary"
										: "text-muted-foreground",
								)}
							/>
						)}
						<div>
							<p className="text-sm font-medium text-foreground">
								{step.label}
							</p>
							<p className="text-xs capitalize text-muted-foreground">
								{step.status}
							</p>
						</div>
					</div>
				))}
			</div>
		</Card>
	);
}
