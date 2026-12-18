import { Badge } from "@/components/ui/badge";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { formatValidationCheckName } from "./scraperFormat";
import { MiniStat, ValidationCheckBadge } from "./scraperWidgets";

import type { ScrapersView } from "./useScraperDerivedStats";

export function ValidationResultPanel({ view }: { view: ScrapersView }) {
	const { validationResult } = view;
	if (!validationResult) return null;
	return (
		<div className="grid lg:grid-cols-3 gap-4">
			<div className="lg:col-span-2 border border-border rounded-md overflow-hidden">
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Check</TableHead>
							<TableHead>Status</TableHead>
							<TableHead>Diagnostic</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{validationResult.checks.map((check) => (
							<TableRow key={check.name}>
								<TableCell className="font-medium text-sm">
									{formatValidationCheckName(check.name)}
								</TableCell>
								<TableCell>
									<ValidationCheckBadge status={check.status} />
								</TableCell>
								<TableCell className="text-sm text-muted-foreground">
									{check.message}
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</div>

			<div className="space-y-3">
				<div className="grid grid-cols-2 gap-2 text-sm">
					<MiniStat
						label="Found"
						value={validationResult.stats.meetingsFound}
					/>
					<MiniStat
						label="Documents"
						value={validationResult.stats.documentReady}
					/>
					<MiniStat
						label="Summary Ready"
						value={validationResult.stats.summaryReady}
					/>
					<MiniStat
						label="Duplicates"
						value={validationResult.stats.duplicates}
					/>
				</div>

				{validationResult.meetingSample.length > 0 && (
					<div className="border border-border rounded-md divide-y divide-border">
						{validationResult.meetingSample
							.slice(0, 3)
							.map((meeting, index) => (
								<div key={`${meeting.sourceUrl}-${index}`} className="p-3">
									<p className="text-sm font-medium text-foreground line-clamp-1">
										{meeting.title}
									</p>
									<div className="mt-2 flex flex-wrap gap-1.5">
										<Badge variant="outline" className="text-xs">
											{meeting.documentReady ? "Document" : "No document"}
										</Badge>
										<Badge variant="outline" className="text-xs">
											{meeting.summaryReady ? "Summary ready" : "Not ready"}
										</Badge>
										{meeting.duplicate && (
											<Badge variant="warning" className="text-xs">
												Duplicate
											</Badge>
										)}
									</div>
								</div>
							))}
					</div>
				)}
			</div>
		</div>
	);
}
