import { Badge } from "@/components/ui/badge";
import { TableCell, TableRow } from "@/components/ui/table";
import { MunicipalityRowActions } from "./MunicipalityRowActions";
import { formatRelativeTime } from "./municipalityFormat";
import { ScrapeStatusBadge } from "./municipalityWidgets";
import type { MunicipalitiesView } from "./useMunicipalityToggleActions";

export function MunicipalityTableRow({
	view,
	muni,
}: {
	view: MunicipalitiesView;
	muni: NonNullable<MunicipalitiesView["filteredMunicipalities"]>[number];
}) {
	const { handleToggleActive, handleToggleVerified } = view;
	return (
		<TableRow>
			<TableCell>
				<div className="flex flex-col">
					<span className="font-medium text-foreground">{muni.name}</span>
					{muni.county && (
						<span className="text-xs text-muted-foreground">
							{muni.county} County
						</span>
					)}
				</div>
			</TableCell>
			<TableCell>{muni.state}</TableCell>
			<TableCell>
				<Badge variant="outline" className="text-xs">
					{muni.platform}
				</Badge>
			</TableCell>
			<TableCell>
				<div className="flex items-center gap-2">
					<Badge
						variant={muni.isActive ? "success" : "secondary"}
						className="text-xs cursor-pointer"
						onClick={() => handleToggleActive(muni._id)}
					>
						{muni.isActive ? "Active" : "Inactive"}
					</Badge>
					{muni.isVerified && (
						<Badge
							variant="info"
							className="text-xs cursor-pointer"
							onClick={() => handleToggleVerified(muni._id, muni.isVerified)}
						>
							Verified
						</Badge>
					)}
				</div>
			</TableCell>
			<TableCell className="text-sm">
				<div className="flex flex-col gap-0.5">
					<span className="text-muted-foreground">
						{muni.lastScrapedAt
							? formatRelativeTime(muni.lastScrapedAt)
							: "Never"}
					</span>
					{muni.lastScrapeStatus && (
						<ScrapeStatusBadge status={muni.lastScrapeStatus} />
					)}
				</div>
			</TableCell>
			<MunicipalityRowActions view={view} muni={muni} />
		</TableRow>
	);
}
