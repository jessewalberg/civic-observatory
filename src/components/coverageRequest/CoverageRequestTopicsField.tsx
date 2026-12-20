import { Check } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { TOPIC_OPTIONS } from "@/lib/subscriptionOptions";
import { cn } from "@/lib/utils";
import type { CoverageRequestFormView } from "./useCoverageRequestForm";

export function CoverageRequestTopicsField({
	view,
}: {
	view: CoverageRequestFormView;
}) {
	const { formId, topicInterests, toggleTopic } = view;
	return (
		<div className="space-y-3">
			<Label>Topics</Label>
			<div className="grid gap-2 sm:grid-cols-2">
				{TOPIC_OPTIONS.map((topic) => {
					const checked = topicInterests.includes(topic);
					const topicId = `${formId}-topic-${topic
						.toLowerCase()
						.replace(/[^a-z0-9]+/g, "-")}`;
					return (
						<div
							key={topic}
							className={cn(
								"flex min-h-10 cursor-pointer items-center gap-3 rounded-md border border-border px-3 py-2 text-sm transition-colors",
								checked && "border-primary/40 bg-primary/5",
							)}
						>
							<Checkbox
								id={topicId}
								checked={checked}
								onCheckedChange={() => toggleTopic(topic)}
							/>
							<Label
								htmlFor={topicId}
								className="flex-1 cursor-pointer text-foreground"
							>
								{topic}
							</Label>
							{checked && <Check className="h-4 w-4 text-primary" />}
						</div>
					);
				})}
			</div>
		</div>
	);
}
