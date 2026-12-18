import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { ALERT_FREQUENCY_OPTIONS } from "@/lib/subscriptionOptions";
import type { SubscriptionModalView } from "./useSubscriptionActions";

export function AlertFrequencyField({ view }: { view: SubscriptionModalView }) {
	const { alertFrequency, canUseImmediate, setAlertFrequency } = view;
	return (
		<div className="space-y-3">
			<Label className="text-sm font-medium">Alert Frequency</Label>
			<Select
				value={alertFrequency}
				onValueChange={(value) =>
					setAlertFrequency(value as typeof alertFrequency)
				}
			>
				<SelectTrigger>
					<SelectValue />
				</SelectTrigger>
				<SelectContent>
					{ALERT_FREQUENCY_OPTIONS.map((freq) => (
						<SelectItem
							key={freq.value}
							value={freq.value}
							disabled={freq.value === "immediate" && !canUseImmediate}
						>
							<div className="flex flex-col">
								<span>{freq.label}</span>
								<span className="text-xs text-muted-foreground">
									{freq.description}
									{freq.value === "immediate" &&
										!canUseImmediate &&
										" (Pro only)"}
								</span>
							</div>
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</div>
	);
}
