import { Card } from "@/components/ui/card";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { MunicipalityRowGroup } from "./MunicipalityRowGroup";
import { MunicipalityTableFilters } from "./MunicipalityTableFilters";
import type { ScrapersView } from "./useScraperDerivedStats";

export function MunicipalityTableColumn({ view }: { view: ScrapersView }) {
	const { filteredMunicipalities } = view;
	return (
		<div className="lg:col-span-2">
			<Card>
				<MunicipalityTableFilters view={view} />
				<div className="max-h-[600px] overflow-y-auto">
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Municipality</TableHead>
								<TableHead>Platform</TableHead>
								<TableHead>Status</TableHead>
								<TableHead>Last Scraped</TableHead>
								<TableHead className="text-right">Actions</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{filteredMunicipalities?.map((muni) => (
								<MunicipalityRowGroup key={muni._id} view={view} muni={muni} />
							))}
							{(!filteredMunicipalities ||
								filteredMunicipalities.length === 0) && (
								<TableRow>
									<TableCell
										colSpan={5}
										className="text-center py-8 text-muted-foreground"
									>
										No municipalities configured.
									</TableCell>
								</TableRow>
							)}
						</TableBody>
					</Table>
				</div>
			</Card>
		</div>
	);
}
