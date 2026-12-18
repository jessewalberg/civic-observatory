import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { SubscriptionModalView } from "./useSubscriptionActions";

export function KeywordsField({ view }: { view: SubscriptionModalView }) {
	const {
		baseId,
		keywordsExclude,
		keywordsInclude,
		setKeywordsExclude,
		setKeywordsInclude,
	} = view;
	return (
		<div className="space-y-3">
			<Label className="text-sm font-medium">
				Keywords
				<span className="text-muted-foreground font-normal ml-2">
					(optional)
				</span>
			</Label>
			<div className="space-y-3">
				<div>
					<Label
						htmlFor={`${baseId}-keywords-include`}
						className="text-xs text-muted-foreground"
					>
						Include (comma-separated)
					</Label>
					<Input
						id={`${baseId}-keywords-include`}
						placeholder="e.g., rezoning, budget, parks"
						value={keywordsInclude}
						onChange={(e) => setKeywordsInclude(e.target.value)}
						className="mt-1"
					/>
					<p className="text-xs text-muted-foreground mt-1">
						Only alert if these words appear in the summary
					</p>
				</div>
				<div>
					<Label
						htmlFor={`${baseId}-keywords-exclude`}
						className="text-xs text-muted-foreground"
					>
						Exclude (comma-separated)
					</Label>
					<Input
						id={`${baseId}-keywords-exclude`}
						placeholder="e.g., routine, administrative"
						value={keywordsExclude}
						onChange={(e) => setKeywordsExclude(e.target.value)}
						className="mt-1"
					/>
					<p className="text-xs text-muted-foreground mt-1">
						Skip alerts if these words appear in the summary
					</p>
				</div>
			</div>
		</div>
	);
}
