import { ClipboardCheck } from "lucide-react";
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
import { OnboardingChecklistTableRow } from "./OnboardingChecklistTableRow";
import type { CoverageDashboardView } from "./useCoverageDashboard";

export function OnboardingChecklistCard({
	view,
}: {
	view: CoverageDashboardView;
}) {
	const { nextChecklistRows } = view;
	return (
		<Card className="mb-6">
			<div className="p-4 border-b border-border flex items-center justify-between gap-4">
				<div>
					<div className="flex items-center gap-2">
						<ClipboardCheck className="h-4 w-4 text-primary" />
						<h2 className="font-display text-lg font-semibold text-foreground">
							Onboarding Checklist
						</h2>
					</div>
					<p className="text-xs text-muted-foreground mt-1">
						Next five municipalities by setup state
					</p>
				</div>
				<Badge
					variant={nextChecklistRows.length > 0 ? "warning" : "success"}
					className="text-xs"
				>
					{nextChecklistRows.length} active
				</Badge>
			</div>
			<div className="overflow-x-auto">
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Municipality</TableHead>
							<TableHead>Status</TableHead>
							<TableHead>Visibility</TableHead>
							<TableHead>Source</TableHead>
							<TableHead>Platform</TableHead>
							<TableHead>Test Scrape</TableHead>
							<TableHead>Summary</TableHead>
							<TableHead>Publish</TableHead>
							<TableHead>Next Action</TableHead>
							<TableHead className="text-right">Controls</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{nextChecklistRows.length === 0 ? (
							<TableRow>
								<TableCell
									colSpan={10}
									className="text-center py-8 text-muted-foreground"
								>
									No active onboarding checklist items.
								</TableCell>
							</TableRow>
						) : (
							nextChecklistRows.map((row) => (
								<OnboardingChecklistTableRow
									key={row.municipality.id}
									view={view}
									row={row}
								/>
							))
						)}
					</TableBody>
				</Table>
			</div>
		</Card>
	);
}
