import { Card } from "@/components/ui/card";
import { RequestFilters } from "./RequestFilters";
import { RequestTable } from "./RequestTable";
import type { CoverageRequestsView } from "./useCoverageRequestActions";

export function RequestQueueCard({
	view,
	requests,
}: {
	view: CoverageRequestsView;
	requests: NonNullable<CoverageRequestsView["requests"]>;
}) {
	return (
		<Card>
			<div className="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center md:justify-between">
				<div>
					<h2 className="font-display text-lg font-semibold text-foreground">
						Request Queue
					</h2>
					<p className="text-xs text-muted-foreground">
						{requests.length} matching request
						{requests.length === 1 ? "" : "s"}
					</p>
				</div>
				<RequestFilters view={view} />
			</div>

			<RequestTable view={view} requests={requests} />
		</Card>
	);
}
