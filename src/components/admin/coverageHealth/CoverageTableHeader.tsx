import { TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SortableHead } from "./coverageWidgets";

import type { CoverageDashboardView } from "./useCoverageDashboard";

export function CoverageTableHeader({ view }: { view: CoverageDashboardView }) {
	const { sort, updateSort } = view;
	return (
		<TableHeader>
			<TableRow>
				<SortableHead
					label="Municipality"
					sortKey="name"
					sort={sort}
					onSort={updateSort}
				/>
				<SortableHead
					label="Health"
					sortKey="health"
					sort={sort}
					onSort={updateSort}
				/>
				<TableHead>Visibility</TableHead>
				<SortableHead
					label="Platform"
					sortKey="platform"
					sort={sort}
					onSort={updateSort}
				/>
				<SortableHead
					label="Last Scrape"
					sortKey="lastScrape"
					sort={sort}
					onSort={updateSort}
				/>
				<SortableHead
					label="Last Summary"
					sortKey="lastSummary"
					sort={sort}
					onSort={updateSort}
				/>
				<SortableHead
					label="Coverage"
					sortKey="coverage"
					sort={sort}
					onSort={updateSort}
				/>
				<SortableHead
					label="Success"
					sortKey="scrapeSuccess"
					sort={sort}
					onSort={updateSort}
				/>
				<SortableHead
					label="Last Failure"
					sortKey="failure"
					sort={sort}
					onSort={updateSort}
				/>
				<TableHead className="text-right">Controls</TableHead>
			</TableRow>
		</TableHeader>
	);
}
