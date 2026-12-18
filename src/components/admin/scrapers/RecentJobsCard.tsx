import { Clock } from "lucide-react";
import { Card } from "@/components/ui/card";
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

export function RecentJobsCard({ view }: { view: ScrapersView }) {
	const { recentJobs } = view;
	return (
		<Card>
			<div className="p-4 border-b border-border flex items-center gap-2">
				<Clock className="h-4 w-4 text-muted-foreground" />
				<h2 className="font-display text-lg font-semibold text-foreground">
					Recent Activity
				</h2>
			</div>
			<div className="max-h-[400px] overflow-y-auto">
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Municipality</TableHead>
							<TableHead>Status</TableHead>
							<TableHead>Time</TableHead>
							<TableHead>Found</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{recentJobs?.slice(0, 10).map((job) => (
							<TableRow key={job._id}>
								<TableCell>
									<span className="font-medium text-foreground text-sm">
										{job.municipality?.name ?? "Unknown"}
									</span>
								</TableCell>
								<TableCell>
									<StatusBadge status={job.status} />
								</TableCell>
								<TableCell className="text-muted-foreground text-sm">
									{formatRelativeTime(job.createdAt)}
								</TableCell>
								<TableCell className="text-muted-foreground text-sm">
									{job.meetingsFound ?? 0}
								</TableCell>
							</TableRow>
						))}
						{(!recentJobs || recentJobs.length === 0) && (
							<TableRow>
								<TableCell
									colSpan={4}
									className="text-center py-8 text-muted-foreground"
								>
									No recent jobs.
								</TableCell>
							</TableRow>
						)}
					</TableBody>
				</Table>
			</div>
		</Card>
	);
}
