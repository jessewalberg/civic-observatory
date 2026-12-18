import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { TOPIC_OPTIONS } from "@/lib/subscriptionOptions";
import type { SubscriptionModalView } from "./useSubscriptionActions";

export function TopicsField({ view }: { view: SubscriptionModalView }) {
	const { baseId, handleTopicToggle, selectedTopics } = view;
	return (
		<div className="space-y-3">
			<Label className="text-sm font-medium">
				Topics
				<span className="text-muted-foreground font-normal ml-2">
					(optional)
				</span>
			</Label>
			<p className="text-xs text-muted-foreground">
				Filter alerts by topics of interest, or leave empty for all topics.
			</p>
			<div className="grid grid-cols-2 gap-2">
				{TOPIC_OPTIONS.map((topic) => (
					<label
						key={topic}
						htmlFor={`${baseId}-topic-${topic}`}
						className="flex items-center gap-2 p-2 rounded-md border border-border hover:bg-muted/50 cursor-pointer transition-colors"
					>
						<Checkbox
							id={`${baseId}-topic-${topic}`}
							checked={selectedTopics.includes(topic)}
							onCheckedChange={() => handleTopicToggle(topic)}
						/>
						<span className="text-sm">{topic}</span>
					</label>
				))}
			</div>
		</div>
	);
}
