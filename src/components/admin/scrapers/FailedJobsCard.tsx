import { AlertCircle, Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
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

import type { ScrapersView } from "./useScraperDerivedStats";

export function FailedJobsCard({ view }: { view: ScrapersView }) {
	const { failedJobs, retryingIds, handleRetryJob } = view;
	if (!failedJobs) return null;
	return (
		<Card>
			<div className="p-4 border-b border-border flex items-center gap-2">
				<AlertCircle className="h-4 w-4 text-red-400" />
				<h2 className="font-display text-lg font-semibold text-foreground">
					Recent Failures
				</h2>
			</div>
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>Municipality</TableHead>
						<TableHead>Error</TableHead>
						<TableHead className="text-right">Retry</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{failedJobs.slice(0, 5).map((job) => {
						const isRetrying = retryingIds.has(job._id);
						return (
							<TableRow key={job._id} className="bg-red-500/5">
								<TableCell>
									<div className="flex flex-col">
										<span className="font-medium text-foreground text-sm">
											{job.municipality?.name ?? "Unknown"}
										</span>
										<span className="text-muted-foreground text-xs">
											{formatRelativeTime(job.createdAt)}
										</span>
									</div>
								</TableCell>
								<TableCell className="max-w-[140px]">
									<p className="text-red-400 text-xs font-mono truncate">
										{job.firstError ?? "Unknown error"}
									</p>
								</TableCell>
								<TableCell className="text-right">
									<Button
										size="sm"
										variant="ghost"
										className="h-7 w-7 p-0"
										onClick={() =>
											handleRetryJob(
												job._id,
												job.municipality?.name ?? "Unknown",
											)
										}
										disabled={isRetrying}
										title="Retry this scrape"
									>
										{isRetrying ? (
											<Loader2 className="h-3 w-3 animate-spin" />
										) : (
											<RotateCcw className="h-3 w-3" />
										)}
									</Button>
								</TableCell>
							</TableRow>
						);
					})}
				</TableBody>
			</Table>
		</Card>
	);
}
