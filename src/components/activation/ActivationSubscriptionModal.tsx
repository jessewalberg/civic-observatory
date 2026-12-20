import { SubscriptionModal } from "@/components/SubscriptionModal";
import type { ActivationView } from "./useActivationHandlers";

export function ActivationSubscriptionModal({
	view,
	user,
	selectedMunicipality,
}: {
	view: ActivationView;
	user: NonNullable<ActivationView["user"]>;
	selectedMunicipality: NonNullable<ActivationView["selectedMunicipality"]>;
}) {
	const {
		isSubscriptionModalOpen,
		setIsSubscriptionModalOpen,
		existingSubscription,
		selectedTopics,
		selectedMeetingTypes,
	} = view;
	return (
		<SubscriptionModal
			open={isSubscriptionModalOpen}
			onOpenChange={setIsSubscriptionModalOpen}
			municipalityId={selectedMunicipality._id}
			municipalityName={selectedMunicipality.name}
			existingSubscription={existingSubscription ?? null}
			defaultTopicFilters={selectedTopics}
			defaultMeetingTypes={selectedMeetingTypes}
			userTier={user.tier}
		/>
	);
}
