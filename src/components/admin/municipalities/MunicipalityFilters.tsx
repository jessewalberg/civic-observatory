import { Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";

import type { MunicipalitiesView } from "./useMunicipalityToggleActions";

export function MunicipalityFilters({ view }: { view: MunicipalitiesView }) {
	const {
		searchQuery,
		setSearchQuery,
		filterPlatform,
		setFilterPlatform,
		filterStatus,
		setFilterStatus,
		filterScrapeStatus,
		setFilterScrapeStatus,
	} = view;
	return (
		<Card className="p-4 mb-6">
			<div className="flex flex-col sm:flex-row gap-4">
				<div className="flex-1">
					<div className="relative">
						<Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
						<Input
							placeholder="Search by name or state..."
							value={searchQuery}
							onChange={(e) => setSearchQuery(e.target.value)}
							className="pl-10"
						/>
					</div>
				</div>
				<Select value={filterPlatform} onValueChange={setFilterPlatform}>
					<SelectTrigger className="w-[150px]">
						<SelectValue placeholder="Platform" />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="all">All Platforms</SelectItem>
						<SelectItem value="granicus">Granicus</SelectItem>
						<SelectItem value="civicplus">CivicPlus</SelectItem>
						<SelectItem value="generic">Generic</SelectItem>
						<SelectItem value="manual">Manual</SelectItem>
					</SelectContent>
				</Select>
				<Select value={filterStatus} onValueChange={setFilterStatus}>
					<SelectTrigger className="w-[150px]">
						<SelectValue placeholder="Status" />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="all">All Status</SelectItem>
						<SelectItem value="active">Active</SelectItem>
						<SelectItem value="inactive">Inactive</SelectItem>
						<SelectItem value="verified">Verified</SelectItem>
					</SelectContent>
				</Select>
				<Select
					value={filterScrapeStatus}
					onValueChange={setFilterScrapeStatus}
				>
					<SelectTrigger className="w-[150px]">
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
		</Card>
	);
}
