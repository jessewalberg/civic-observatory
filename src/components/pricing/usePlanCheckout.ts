import { useState } from "react";
import { toast } from "sonner";
import { useCommand, useRead } from "@/lib/data";
import { api } from "../../../server/api";
import type { PlanDefinition } from "./pricingData";

export function usePlanCheckout(plan: PlanDefinition, isLoggedIn: boolean) {
	const [isLoading, setIsLoading] = useState(false);
	const usageStats = useRead(
		api.functions.usage.queries.getUsageStats,
		isLoggedIn ? {} : "skip",
	);
	const createCheckoutSession = useCommand(
		api.functions.stripe.actions.createCheckoutSession,
	);
	const createPortalSession = useCommand(
		api.functions.stripe.actions.createPortalSession,
	);
	const currentTier = usageStats?.tier || "anonymous";
	const isCurrentPlan = currentTier.toLowerCase() === plan.name.toLowerCase();
	const isPro = plan.name === "Pro";
	const isUserPro = currentTier === "pro";
	const handleUpgrade = async () => {
		if (!isLoggedIn) return;
		setIsLoading(true);
		try {
			const { url } = await createCheckoutSession({});
			if (url) {
				window.location.href = url;
			}
		} catch (error) {
			console.error("Failed to create checkout session:", error);
			toast.error(
				"Failed to start checkout. Please try again or contact support.",
			);
			setIsLoading(false);
		}
	};
	const handleManagePlan = async () => {
		if (!isLoggedIn) return;
		setIsLoading(true);
		try {
			const { url } = await createPortalSession({});
			if (url) {
				window.location.href = url;
			}
		} catch (error) {
			console.error("Failed to create portal session:", error);
			toast.error(
				"Failed to open billing portal. Please try again or contact support.",
			);
			setIsLoading(false);
		}
	};
	return {
		isLoading,
		isCurrentPlan,
		isPro,
		isUserPro,
		handleUpgrade,
		handleManagePlan,
	};
}
