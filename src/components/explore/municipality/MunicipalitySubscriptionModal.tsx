import { SubscriptionModal } from "@/components/SubscriptionModal";
import type { MunicipalityDetailView } from "./useMunicipalityDetailData";

export function MunicipalitySubscriptionModal({
	view,
	municipality,
}: {
	view: MunicipalityDetailView;
	municipality: NonNullable<MunicipalityDetailView["municipality"]>;
}) {
	const { showSubscribeModal, setShowSubscribeModal, existingSubscription } =
		view;
	return (
		<SubscriptionModal
			open={showSubscribeModal}
			onOpenChange={setShowSubscribeModal}
			municipalityId={municipality._id}
			municipalityName={municipality.name}
			existingSubscription={existingSubscription ?? null}
		/>
	);
}
