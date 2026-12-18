import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatDateTime } from "./investigationFormat";

import type { InvestigationsView } from "./useInvestigationUnstickAction";

export function AuditDiagnosisCard({ view }: { view: InvestigationsView }) {
	const { audit } = view;
	if (!audit) return null;
	return (
		<Card className="p-4 mb-6">
			<div className="flex items-center justify-between gap-3 mb-2">
				<h2 className="font-display text-lg font-semibold text-foreground">
					Municipality Status
				</h2>
				<Badge variant="outline">{audit.municipality.platform}</Badge>
			</div>
			{audit.health.status !== "healthy" && (
				<div className="mb-3 rounded border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">
					{audit.health.status === "no_summaries" &&
						"This municipality has meetings but no summaries yet."}
					{audit.health.status === "stale_processing" &&
						`Some meetings are stuck in processing for over ${audit.health.staleMinutes} minutes and are now treated as requeue candidates.`}
					{audit.health.status === "failing" &&
						"There are failed meetings that need requeue or investigation."}
				</div>
			)}
			<div className="grid md:grid-cols-2 gap-3 text-sm">
				<div>
					<span className="text-muted-foreground">Last scrape attempt:</span>{" "}
					<span className="text-foreground">
						{formatDateTime(audit.municipality.lastScrapedAt)}
					</span>
				</div>
				<div>
					<span className="text-muted-foreground">Scrape status:</span>{" "}
					<span className="text-foreground">
						{audit.municipality.lastScrapeStatus ?? "unknown"}
					</span>
					<span className="text-xs text-muted-foreground ml-2">
						({audit.municipality.lastScrapeStatusSource})
					</span>
				</div>
			</div>
			{audit.municipality.latestScrapeJob && (
				<div className="grid md:grid-cols-3 gap-3 text-sm mt-3">
					<div>
						<span className="text-muted-foreground">Job status:</span>{" "}
						<span className="text-foreground">
							{audit.municipality.latestScrapeJob.status}
						</span>
					</div>
					<div>
						<span className="text-muted-foreground">Meetings found:</span>{" "}
						<span className="text-foreground">
							{audit.municipality.latestScrapeJob.meetingsFound}
						</span>
					</div>
					<div>
						<span className="text-muted-foreground">Meetings created:</span>{" "}
						<span className="text-foreground">
							{audit.municipality.latestScrapeJob.meetingsCreated}
						</span>
					</div>
				</div>
			)}
			{audit.municipality.lastScrapeError && (
				<div className="mt-3 rounded border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">
					{audit.municipality.lastScrapeError}
				</div>
			)}
		</Card>
	);
}
