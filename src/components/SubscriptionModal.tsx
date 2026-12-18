import { AgendaPreviewToggle } from "@/components/subscriptionModal/AgendaPreviewToggle";
import { AlertFrequencyField } from "@/components/subscriptionModal/AlertFrequencyField";
import { AlertPreviewPanel } from "@/components/subscriptionModal/AlertPreviewPanel";
import { EmailToggle } from "@/components/subscriptionModal/EmailToggle";
import { KeywordsField } from "@/components/subscriptionModal/KeywordsField";
import { MeetingTypesField } from "@/components/subscriptionModal/MeetingTypesField";
import { SubscriptionModalFooter } from "@/components/subscriptionModal/SubscriptionModalFooter";
import { SubscriptionModalHeader } from "@/components/subscriptionModal/SubscriptionModalHeader";
import type { SubscriptionModalProps } from "@/components/subscriptionModal/subscriptionModalTypes";
import { TopicsField } from "@/components/subscriptionModal/TopicsField";
import { useSubscriptionActions } from "@/components/subscriptionModal/useSubscriptionActions";
import { useSubscriptionForm } from "@/components/subscriptionModal/useSubscriptionForm";
import { Dialog, DialogContent } from "@/components/ui/dialog";

export function SubscriptionModal(props: SubscriptionModalProps) {
	const { open, onOpenChange } = props;
	const form = useSubscriptionForm(props);
	const actions = useSubscriptionActions(props, form);
	const view = { ...props, ...form, ...actions };
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
				<SubscriptionModalHeader view={view} />

				<div className="space-y-6 py-4">
					{/* Alert Frequency */}
					<AlertFrequencyField view={view} />

					{/* Meeting Types */}
					<MeetingTypesField view={view} />

					{/* Topics */}
					<TopicsField view={view} />

					{/* Keywords */}
					<KeywordsField view={view} />

					{/* Alert Preview */}
					<AlertPreviewPanel view={view} />

					{/* Agenda Preview Toggle */}
					<AgendaPreviewToggle view={view} />

					{/* Email Toggle */}
					<EmailToggle view={view} />
				</div>

				<SubscriptionModalFooter view={view} />
			</DialogContent>
		</Dialog>
	);
}
