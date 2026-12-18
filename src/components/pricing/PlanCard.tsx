import { Check } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { PlanCardAction } from "./PlanCardAction";
import type { PlanDefinition } from "./pricingData";
import { usePlanCheckout } from "./usePlanCheckout";

export function PlanCard({
	plan,
	isLoggedIn,
}: {
	plan: PlanDefinition;
	isLoggedIn: boolean;
}) {
	const checkout = usePlanCheckout(plan, isLoggedIn);
	return (
		<Card
			className={cn(
				"p-6 relative overflow-hidden",
				plan.highlighted && "border-primary ring-1 ring-primary/20",
			)}
		>
			{plan.highlighted && (
				<div className="absolute top-0 right-0">
					<div className="bg-primary text-primary-foreground text-xs font-medium px-3 py-1 rounded-bl-lg">
						Most Popular
					</div>
				</div>
			)}

			<div className="mb-6">
				<h3 className="font-display text-2xl font-bold text-foreground mb-1">
					{plan.name}
				</h3>
				<div className="flex items-baseline gap-1 mb-2">
					<span className="text-4xl font-bold text-foreground">
						{plan.price}
					</span>
					<span className="text-muted-foreground">/{plan.period}</span>
				</div>
				<p className="text-sm text-muted-foreground">{plan.description}</p>
			</div>

			<ul className="space-y-3 mb-6">
				{plan.features.map((feature) => (
					<li key={feature} className="flex items-start gap-2">
						<Check className="h-5 w-5 text-primary flex-shrink-0" />
						<span className="text-sm text-foreground">{feature}</span>
					</li>
				))}
			</ul>

			<PlanCardAction plan={plan} isLoggedIn={isLoggedIn} checkout={checkout} />
		</Card>
	);
}
