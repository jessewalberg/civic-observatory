import { FlaskConical } from "lucide-react";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "./scraperWidgets";
import type { ScrapersView } from "./useScraperDerivedStats";
import { ValidationControls } from "./ValidationControls";
import { ValidationResultPanel } from "./ValidationResultPanel";
import { ValidationRunHistory } from "./ValidationRunHistory";

export function ValidationCard({ view }: { view: ScrapersView }) {
	const { validationResult, validationRuns } = view;
	return (
		<Card className="mb-8">
			<div className="p-4 border-b border-border flex items-center gap-2">
				<FlaskConical className="h-4 w-4 text-primary" />
				<h2 className="font-display text-lg font-semibold text-foreground">
					Validation Runner
				</h2>
				{validationResult && <StatusBadge status={validationResult.status} />}
			</div>
			<div className="p-4 space-y-4">
				<ValidationControls view={view} />

				{validationResult && <ValidationResultPanel view={view} />}

				{validationRuns && validationRuns.length > 0 && (
					<ValidationRunHistory view={view} />
				)}
			</div>
		</Card>
	);
}
