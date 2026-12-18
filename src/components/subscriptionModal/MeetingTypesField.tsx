import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { MEETING_TYPE_OPTIONS } from "@/lib/subscriptionOptions";
import type { SubscriptionModalView } from "./useSubscriptionActions";

export function MeetingTypesField({ view }: { view: SubscriptionModalView }) {
	const { baseId, handleMeetingTypeToggle, selectedMeetingTypes } = view;
	return (
		<div className="space-y-3">
			<Label className="text-sm font-medium">
				Meeting Types
				<span className="text-muted-foreground font-normal ml-2">
					(optional)
				</span>
			</Label>
			<p className="text-xs text-muted-foreground">
				Only get alerts for specific meeting types, or leave empty for all.
			</p>
			<div className="grid grid-cols-2 gap-2">
				{MEETING_TYPE_OPTIONS.map((type) => (
					<label
						key={type.value}
						htmlFor={`${baseId}-meeting-type-${type.value}`}
						className="flex items-center gap-2 p-2 rounded-md border border-border hover:bg-muted/50 cursor-pointer transition-colors"
					>
						<Checkbox
							id={`${baseId}-meeting-type-${type.value}`}
							checked={selectedMeetingTypes.includes(type.value)}
							onCheckedChange={() => handleMeetingTypeToggle(type.value)}
						/>
						<span className="text-sm">{type.label}</span>
					</label>
				))}
			</div>
		</div>
	);
}
