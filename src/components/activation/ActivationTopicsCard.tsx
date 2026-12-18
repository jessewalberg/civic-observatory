import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MEETING_TYPE_OPTIONS, TOPIC_OPTIONS } from "@/lib/subscriptionOptions";

import type { ActivationView } from "./useActivationHandlers";

export function ActivationTopicsCard({ view }: { view: ActivationView }) {
	const {
		selectedTopics,
		toggleTopic,
		selectedMeetingTypes,
		toggleMeetingType,
	} = view;
	return (
		<Card className="p-4">
			<h2 className="font-display text-lg font-semibold text-foreground">
				Choose topics and meeting types
			</h2>
			<div className="mt-4 space-y-4">
				<div>
					<p className="mb-2 text-sm font-medium text-foreground">Topics</p>
					<div className="flex flex-wrap gap-2">
						{TOPIC_OPTIONS.map((topic) => (
							<Button
								key={topic}
								type="button"
								variant={selectedTopics.includes(topic) ? "default" : "outline"}
								size="sm"
								onClick={() => toggleTopic(topic)}
							>
								{selectedTopics.includes(topic) && (
									<Check className="h-3.5 w-3.5" />
								)}
								{topic}
							</Button>
						))}
					</div>
				</div>
				<div>
					<p className="mb-2 text-sm font-medium text-foreground">
						Meeting types
					</p>
					<div className="flex flex-wrap gap-2">
						{MEETING_TYPE_OPTIONS.map((meetingType) => (
							<Button
								key={meetingType.value}
								type="button"
								variant={
									selectedMeetingTypes.includes(meetingType.value)
										? "default"
										: "outline"
								}
								size="sm"
								onClick={() => toggleMeetingType(meetingType.value)}
							>
								{selectedMeetingTypes.includes(meetingType.value) && (
									<Check className="h-3.5 w-3.5" />
								)}
								{meetingType.label}
							</Button>
						))}
					</div>
				</div>
			</div>
		</Card>
	);
}
