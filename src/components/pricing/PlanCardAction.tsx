import { Link } from "@tanstack/react-router";
import { Check, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { PlanDefinition } from "./pricingData";
import type { usePlanCheckout } from "./usePlanCheckout";

export function PlanCardAction({
	plan,
	isLoggedIn,
	checkout,
}: {
	plan: PlanDefinition;
	isLoggedIn: boolean;
	checkout: ReturnType<typeof usePlanCheckout>;
}) {
	const {
		isLoading,
		isCurrentPlan,
		isPro,
		isUserPro,
		handleUpgrade,
		handleManagePlan,
	} = checkout;
	return (
		<>
			{isCurrentPlan ? (
				isUserPro ? (
					<Button
						variant="outline"
						className="w-full"
						onClick={handleManagePlan}
						disabled={isLoading}
					>
						{isLoading ? (
							<Loader2 className="h-4 w-4 mr-2 animate-spin" />
						) : (
							<Check className="h-4 w-4 mr-2" />
						)}
						Manage Plan
					</Button>
				) : (
					<Button variant="outline" className="w-full" disabled>
						<Check className="h-4 w-4 mr-2" />
						Current Plan
					</Button>
				)
			) : isLoggedIn ? (
				isPro ? (
					<Button
						className="w-full"
						onClick={handleUpgrade}
						disabled={isLoading}
					>
						{isLoading ? (
							<Loader2 className="h-4 w-4 mr-2 animate-spin" />
						) : (
							<Sparkles className="h-4 w-4 mr-2" />
						)}
						{plan.cta}
					</Button>
				) : (
					<Link to="/explore">
						<Button variant="outline" className="w-full">
							{plan.cta}
						</Button>
					</Link>
				)
			) : (
				<a href="/sign-in">
					<Button
						className={cn("w-full", !isPro && "variant-outline")}
						variant={isPro ? "default" : "outline"}
					>
						Sign in to {plan.cta}
					</Button>
				</a>
			)}
		</>
	);
}
