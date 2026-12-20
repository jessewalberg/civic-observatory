import { SubscriptionModal } from "@/components/SubscriptionModal";
import type { Subscription } from "./subscriptionTypes";
import type { SubscriptionsView } from "./useSubscriptionActions";

export function EditSubscriptionModal({
	view,
	editingSubscription,
	user,
}: {
	view: SubscriptionsView;
	editingSubscription: Subscription;
	user: NonNullable<SubscriptionsView["user"]>;
}) {
	const { setEditingSubscription } = view;
	return (
		<SubscriptionModal
			open={!!editingSubscription}
			onOpenChange={(open) => !open && setEditingSubscription(null)}
			municipalityId={editingSubscription.municipalityId}
			municipalityName={editingSubscription.municipality?.name ?? "Unknown"}
			existingSubscription={editingSubscription}
			userTier={user.tier}
		/>
	);
}
