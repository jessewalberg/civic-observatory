import { Loader2, Play, RefreshCw, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";

import type { ScrapersView } from "./useScraperDerivedStats";

export function BatchControlsCard({ view }: { view: ScrapersView }) {
	const {
		handleScrapeAllDue,
		batchRunning,
		handleBatchRescrape,
		platformFilter,
		setPlatformFilter,
	} = view;
	return (
		<Card className="mb-8">
			<div className="p-4 border-b border-border">
				<h2 className="font-display text-lg font-semibold text-foreground">
					Batch Operations
				</h2>
			</div>
			<div className="p-4 flex flex-wrap items-center gap-3">
				<Button
					variant="outline"
					size="sm"
					onClick={handleScrapeAllDue}
					disabled={batchRunning !== null}
				>
					{batchRunning === "all-due" ? (
						<Loader2 className="h-3 w-3 animate-spin mr-1.5" />
					) : (
						<Play className="h-3 w-3 mr-1.5" />
					)}
					Scrape All Due
				</Button>

				<Button
					variant="outline"
					size="sm"
					onClick={() => handleBatchRescrape("failed", { failedOnly: true })}
					disabled={batchRunning !== null}
				>
					{batchRunning === "failed" ? (
						<Loader2 className="h-3 w-3 animate-spin mr-1.5" />
					) : (
						<RotateCcw className="h-3 w-3 mr-1.5" />
					)}
					Re-scrape Failed
				</Button>

				<div className="h-6 w-px bg-border" />

				<Select value={platformFilter} onValueChange={setPlatformFilter}>
					<SelectTrigger className="w-[140px] h-8 text-xs">
						<SelectValue placeholder="Platform" />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="all">All Platforms</SelectItem>
						<SelectItem value="civicplus">CivicPlus</SelectItem>
						<SelectItem value="granicus">Granicus</SelectItem>
						<SelectItem value="generic">Generic</SelectItem>
					</SelectContent>
				</Select>

				<Button
					variant="outline"
					size="sm"
					onClick={() => {
						if (platformFilter === "all") {
							handleBatchRescrape("all platforms", {});
						} else {
							handleBatchRescrape(platformFilter, {
								platform: platformFilter as
									| "granicus"
									| "civicplus"
									| "generic",
							});
						}
					}}
					disabled={batchRunning !== null}
				>
					{batchRunning !== null &&
					batchRunning !== "all-due" &&
					batchRunning !== "failed" ? (
						<Loader2 className="h-3 w-3 animate-spin mr-1.5" />
					) : (
						<RefreshCw className="h-3 w-3 mr-1.5" />
					)}
					Re-scrape{" "}
					{platformFilter === "all"
						? "All"
						: platformFilter.charAt(0).toUpperCase() + platformFilter.slice(1)}
				</Button>

				{batchRunning && (
					<span className="text-xs text-muted-foreground animate-pulse">
						Scheduling batch...
					</span>
				)}
			</div>
		</Card>
	);
}
