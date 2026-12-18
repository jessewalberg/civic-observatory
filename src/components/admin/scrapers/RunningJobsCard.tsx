import { Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { formatDuration } from "./scraperFormat";

import type { ScrapersView } from "./useScraperDerivedStats";

export function RunningJobsCard({ view }: { view: ScrapersView }) {
	const { runningJobs } = view;
	if (!runningJobs) return null;
	return (
		<Card>
			<div className="p-4 border-b border-border flex items-center gap-2">
				<Loader2 className="h-4 w-4 animate-spin text-blue-400" />
				<h2 className="font-display text-lg font-semibold text-foreground">
					Running Jobs
				</h2>
				<Badge variant="info" className="text-xs ml-auto">
					{runningJobs.length}
				</Badge>
			</div>
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>Municipality</TableHead>
						<TableHead>Duration</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{runningJobs.map((job) => (
						<TableRow key={job._id} className="bg-blue-500/5">
							<TableCell>
								<span className="font-medium text-foreground text-sm">
									{job.municipality?.name ?? "Unknown"}
								</span>
								{job.municipality?.state && (
									<span className="text-muted-foreground text-xs ml-1">
										{job.municipality.state}
									</span>
								)}
							</TableCell>
							<TableCell className="text-muted-foreground text-sm">
								{job.runningFor
									? formatDuration(job.runningFor)
									: "Starting..."}
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</Card>
	);
}
