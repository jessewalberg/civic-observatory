import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { formatRelativeTime } from "./scraperFormat";
import { StatusBadge } from "./scraperWidgets";

import type { ScrapersView } from "./useScraperDerivedStats";

export function ValidationRunHistory({ view }: { view: ScrapersView }) {
	const { validationRuns } = view;
	if (!validationRuns) return null;
	return (
		<div className="border-t border-border pt-4">
			<div className="flex items-center justify-between mb-2">
				<h3 className="text-sm font-semibold text-foreground">
					Recent Validation Runs
				</h3>
			</div>
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>Source</TableHead>
						<TableHead>Status</TableHead>
						<TableHead>Found</TableHead>
						<TableHead>Time</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{validationRuns.map((run) => (
						<TableRow key={run._id}>
							<TableCell className="max-w-[320px]">
								<div className="flex flex-col">
									<span className="font-medium text-sm text-foreground truncate">
										{run.municipality?.name ?? "Source URL"}
									</span>
									<span className="text-xs text-muted-foreground truncate">
										{run.sourceUrl}
									</span>
								</div>
							</TableCell>
							<TableCell>
								<StatusBadge status={run.status} />
							</TableCell>
							<TableCell className="text-sm text-muted-foreground">
								{run.stats.meetingsFound}
							</TableCell>
							<TableCell className="text-sm text-muted-foreground">
								{formatRelativeTime(run.createdAt)}
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</div>
	);
}
