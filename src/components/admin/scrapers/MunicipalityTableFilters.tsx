import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";

import type { ScrapersView } from "./useScraperDerivedStats";

export function MunicipalityTableFilters({ view }: { view: ScrapersView }) {
	const {
		filteredMunicipalities,
		totalMunicipalities,
		tableSearch,
		setTableSearch,
		tablePlatform,
		setTablePlatform,
		tableScrapeStatus,
		setTableScrapeStatus,
	} = view;
	return (
		<div className="p-4 border-b border-border space-y-3">
			<div className="flex items-center justify-between">
				<h2 className="font-display text-xl font-semibold text-foreground">
					Municipalities
				</h2>
				<span className="text-xs text-muted-foreground">
					{filteredMunicipalities?.length ?? 0} of {totalMunicipalities}
				</span>
			</div>
			<div className="flex flex-wrap gap-2">
				<div className="relative flex-1 min-w-[160px]">
					<Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
					<Input
						placeholder="Search name or state..."
						value={tableSearch}
						onChange={(e) => setTableSearch(e.target.value)}
						className="pl-8 h-8 text-xs"
					/>
				</div>
				<Select value={tablePlatform} onValueChange={setTablePlatform}>
					<SelectTrigger className="w-[120px] h-8 text-xs">
						<SelectValue placeholder="Platform" />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="all">All Platforms</SelectItem>
						<SelectItem value="civicplus">CivicPlus</SelectItem>
						<SelectItem value="granicus">Granicus</SelectItem>
						<SelectItem value="generic">Generic</SelectItem>
					</SelectContent>
				</Select>
				<Select value={tableScrapeStatus} onValueChange={setTableScrapeStatus}>
					<SelectTrigger className="w-[130px] h-8 text-xs">
						<SelectValue placeholder="Scrape Status" />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="all">All Scrapes</SelectItem>
						<SelectItem value="success">Success</SelectItem>
						<SelectItem value="failed">Failed</SelectItem>
						<SelectItem value="partial">Partial</SelectItem>
						<SelectItem value="never">Never Scraped</SelectItem>
					</SelectContent>
				</Select>
			</div>
		</div>
	);
}
