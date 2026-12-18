import { Checkbox } from "@/components/ui/checkbox";
import type { SubscriptionModalView } from "./useSubscriptionActions";

export function EmailToggle({ view }: { view: SubscriptionModalView }) {
	const { baseId, emailEnabled, setEmailEnabled } = view;
	return (
		<label
			htmlFor={`${baseId}-email-notifications`}
			className="flex items-center justify-between p-3 rounded-md border border-border"
		>
			<div>
				<p className="text-sm font-medium">Email Notifications</p>
				<p className="text-xs text-muted-foreground">
					Receive alerts via email
				</p>
			</div>
			<Checkbox
				id={`${baseId}-email-notifications`}
				checked={emailEnabled}
				onCheckedChange={(checked) => setEmailEnabled(checked === true)}
			/>
		</label>
	);
}
