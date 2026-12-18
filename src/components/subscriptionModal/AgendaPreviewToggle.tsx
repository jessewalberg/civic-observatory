import { Checkbox } from "@/components/ui/checkbox";
import type { SubscriptionModalView } from "./useSubscriptionActions";

export function AgendaPreviewToggle({ view }: { view: SubscriptionModalView }) {
	const { agendaAlertsEnabled, baseId, setAgendaAlertsEnabled } = view;
	return (
		<label
			htmlFor={`${baseId}-agenda-alerts`}
			className="flex items-center justify-between p-3 rounded-md border border-border"
		>
			<div>
				<p className="text-sm font-medium">Agenda Preview Alerts</p>
				<p className="text-xs text-muted-foreground">
					Notify me before meetings when published agendas match.
				</p>
			</div>
			<Checkbox
				id={`${baseId}-agenda-alerts`}
				checked={agendaAlertsEnabled}
				onCheckedChange={(checked) => setAgendaAlertsEnabled(checked === true)}
			/>
		</label>
	);
}
