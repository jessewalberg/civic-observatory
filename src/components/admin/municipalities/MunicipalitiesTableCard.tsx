import { Card } from "@/components/ui/card";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { MunicipalityTableRow } from "./MunicipalityTableRow";
import type { MunicipalitiesView } from "./useMunicipalityToggleActions";

export function MunicipalitiesTableCard({
	view,
}: {
	view: MunicipalitiesView;
}) {
	const { filteredMunicipalities } = view;
	return (
		<Card>
			<div className="overflow-x-auto">
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Name</TableHead>
							<TableHead>State</TableHead>
							<TableHead>Platform</TableHead>
							<TableHead>Status</TableHead>
							<TableHead>Last Scraped</TableHead>
							<TableHead className="text-right">Actions</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{filteredMunicipalities?.map((muni) => (
							<MunicipalityTableRow key={muni._id} view={view} muni={muni} />
						))}
						{(!filteredMunicipalities ||
							filteredMunicipalities.length === 0) && (
							<TableRow>
								<TableCell
									colSpan={6}
									className="text-center py-8 text-muted-foreground"
								>
									No municipalities found.
								</TableCell>
							</TableRow>
						)}
					</TableBody>
				</Table>
			</div>
		</Card>
	);
}
