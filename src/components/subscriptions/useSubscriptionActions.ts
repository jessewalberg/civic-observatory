import { toast } from "sonner";
import type { Subscription } from "./subscriptionTypes";
import type { useSubscriptionsData } from "./useSubscriptionsData";

export function useSubscriptionActions({
	toggleActive,
	removeSubscription,
}: Pick<
	ReturnType<typeof useSubscriptionsData>,
	"toggleActive" | "removeSubscription"
>) {
	const handleToggleActive = async (subscription: Subscription) => {
		try {
			const result = await toggleActive({
				subscriptionId: subscription._id,
			});
			toast.success(
				result.isActive ? "Subscription activated" : "Subscription paused",
			);
		} catch (_error) {
			toast.error("Failed to update subscription");
		}
	};
	const handleDelete = async (subscription: Subscription) => {
		if (
			!confirm(
				`Unsubscribe from ${subscription.municipality?.name ?? "this municipality"}?`,
			)
		) {
			return;
		}
		try {
			await removeSubscription({
				subscriptionId: subscription._id,
			});
			toast.success("Unsubscribed");
		} catch (_error) {
			toast.error("Failed to unsubscribe");
		}
	};
	return { handleToggleActive, handleDelete };
}

export type SubscriptionsView = ReturnType<typeof useSubscriptionsData> &
	ReturnType<typeof useSubscriptionActions>;
