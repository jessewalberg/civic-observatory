import { Loader2, Play } from "lucide-react";
import { Fragment } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { MunicipalityDetailsRow } from "./MunicipalityDetailsRow";
import { formatRelativeTime } from "./scraperFormat";
import { StatusBadge } from "./scraperWidgets";
import type { ScrapersView } from "./useScraperDerivedStats";

export function MunicipalityRowGroup({
	view,
	muni,
}: {
	view: ScrapersView;
	muni: NonNullable<ScrapersView["municipalities"]>[number];
}) {
	const { expandedId, scrapingIds, setExpandedId, handleScrapeNow } = view;
	const isManual = muni.platform === "manual";
	const canScrape = muni.isActive && !isManual && muni.meetingsPageUrl;
	const isExpanded = expandedId === muni._id;
	const isScraping = scrapingIds.has(muni._id);
	return (
		<Fragment key={muni._id}>
			<TableRow
				className={cn("cursor-pointer", isExpanded && "bg-muted/30")}
				onClick={() => setExpandedId(isExpanded ? null : muni._id)}
			>
				<TableCell>
					<div className="flex flex-col">
						<span className="font-medium text-foreground">{muni.name}</span>
						<span className="text-xs text-muted-foreground">{muni.state}</span>
					</div>
				</TableCell>
				<TableCell>
					<Badge variant="outline" className="text-xs">
						{muni.platform ?? "unknown"}
					</Badge>
				</TableCell>
				<TableCell>
					<div className="flex items-center gap-2">
						<Badge
							variant={muni.isActive ? "success" : "secondary"}
							className="text-xs"
						>
							{muni.isActive ? "Active" : "Inactive"}
						</Badge>
						{muni.lastScrapeStatus && (
							<StatusBadge status={muni.lastScrapeStatus} />
						)}
					</div>
				</TableCell>
				<TableCell className="text-muted-foreground text-sm">
					{muni.lastScrapedAt
						? formatRelativeTime(muni.lastScrapedAt)
						: "Never"}
				</TableCell>
				<TableCell className="text-right">
					{canScrape && (
						<Button
							size="sm"
							variant="outline"
							onClick={(e) => {
								e.stopPropagation();
								handleScrapeNow(muni._id, muni.name);
							}}
							disabled={isScraping}
						>
							{isScraping ? (
								<Loader2 className="h-3 w-3 animate-spin" />
							) : (
								<Play className="h-3 w-3" />
							)}
							<span className="ml-1">Scrape</span>
						</Button>
					)}
				</TableCell>
			</TableRow>

			{isExpanded && <MunicipalityDetailsRow muni={muni} />}
		</Fragment>
	);
}
