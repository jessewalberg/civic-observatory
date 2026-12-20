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
import { platformLabel } from "./coverageFormat";

import type { CoverageDashboardView } from "./useCoverageDashboard";

export function PlatformHealthCard({ view }: { view: CoverageDashboardView }) {
	const { platformStats } = view;
	return (
		<Card className="mb-6">
			<div className="p-4 border-b border-border flex items-center justify-between gap-4">
				<div>
					<h2 className="font-display text-lg font-semibold text-foreground">
						Platform Health
					</h2>
					<p className="text-xs text-muted-foreground">
						Scraper health by Granicus, CivicPlus, generic, and manual coverage
					</p>
				</div>
			</div>
			<div className="overflow-x-auto">
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Platform</TableHead>
							<TableHead>Total</TableHead>
							<TableHead>Live</TableHead>
							<TableHead>Stale</TableHead>
							<TableHead>Broken</TableHead>
							<TableHead>Pending</TableHead>
							<TableHead>Never Probed</TableHead>
							<TableHead>Unsupported</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{platformStats.map((row) => (
							<TableRow key={row.platform}>
								<TableCell>
									<Badge variant="outline" className="text-xs capitalize">
										{platformLabel(row.platform)}
									</Badge>
								</TableCell>
								<TableCell>{row.total}</TableCell>
								<TableCell>{row.live}</TableCell>
								<TableCell>{row.stale}</TableCell>
								<TableCell>{row.failing}</TableCell>
								<TableCell>{row.pending}</TableCell>
								<TableCell>{row.neverProbed}</TableCell>
								<TableCell>{row.unsupported}</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</div>
		</Card>
	);
}
