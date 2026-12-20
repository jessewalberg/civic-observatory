import { PlanCard } from "./PlanCard";
import { plans } from "./pricingData";

export function PlansGrid({ isAuthenticated }: { isAuthenticated: boolean }) {
	return (
		<div className="grid md:grid-cols-2 gap-8 mb-16">
			{plans.map((plan) => (
				<PlanCard key={plan.name} plan={plan} isLoggedIn={isAuthenticated} />
			))}
		</div>
	);
}
