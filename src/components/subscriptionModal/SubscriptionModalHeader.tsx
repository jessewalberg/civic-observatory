import {
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import type { SubscriptionModalView } from "./useSubscriptionActions";

export function SubscriptionModalHeader({
	view,
}: {
	view: SubscriptionModalView;
}) {
	const { existingSubscription, municipalityName } = view;
	return (
		<DialogHeader>
			<DialogTitle className="font-display">
				{existingSubscription ? "Edit Subscription" : "Subscribe"}
			</DialogTitle>
			<DialogDescription>
				Get notified when new meeting summaries are available for{" "}
				<span className="font-medium text-foreground">{municipalityName}</span>
			</DialogDescription>
		</DialogHeader>
	);
}
