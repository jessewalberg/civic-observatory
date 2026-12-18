import { ExternalLink } from "lucide-react";
import { TableCell, TableRow } from "@/components/ui/table";
import type { ScrapersView } from "./useScraperDerivedStats";

export function MunicipalityDetailsRow({
	muni,
}: {
	muni: NonNullable<ScrapersView["municipalities"]>[number];
}) {
	return (
		<TableRow>
			<TableCell colSpan={5} className="p-0">
				<div className="bg-muted/20 border-t border-border p-4">
					<div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
						<div>
							<p className="text-muted-foreground mb-1">Platform</p>
							<p className="text-foreground">{muni.platform ?? "Not set"}</p>
						</div>
						<div>
							<p className="text-muted-foreground mb-1">Last Scraped</p>
							<p className="text-foreground">
								{muni.lastScrapedAt
									? new Date(muni.lastScrapedAt).toLocaleString()
									: "Never"}
							</p>
						</div>
						<div>
							<p className="text-muted-foreground mb-1">Last Status</p>
							<p className="text-foreground">
								{muni.lastScrapeStatus ?? "N/A"}
							</p>
						</div>
						<div>
							<p className="text-muted-foreground mb-1">Active</p>
							<p className="text-foreground">{muni.isActive ? "Yes" : "No"}</p>
						</div>
						{muni.meetingsPageUrl && (
							<div className="col-span-2 md:col-span-4">
								<p className="text-muted-foreground mb-1">Meetings URL</p>
								<a
									href={muni.meetingsPageUrl}
									target="_blank"
									rel="noopener noreferrer"
									className="text-primary hover:underline flex items-center gap-1 break-all"
									onClick={(e) => e.stopPropagation()}
								>
									{muni.meetingsPageUrl}
									<ExternalLink className="h-3 w-3 flex-shrink-0" />
								</a>
							</div>
						)}
						{muni.lastScrapeError && (
							<div className="col-span-2 md:col-span-4">
								<p className="text-muted-foreground mb-1">Last Error</p>
								<p className="text-red-400 text-xs font-mono bg-red-500/10 p-2 rounded">
									{muni.lastScrapeError}
								</p>
							</div>
						)}
					</div>
				</div>
			</TableCell>
		</TableRow>
	);
}
