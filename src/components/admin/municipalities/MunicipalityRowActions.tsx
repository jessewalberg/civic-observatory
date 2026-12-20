import { Edit, ExternalLink, Loader2, Play, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TableCell } from "@/components/ui/table";
import type { MunicipalitiesView } from "./useMunicipalityToggleActions";

export function MunicipalityRowActions({
	view,
	muni,
}: {
	view: MunicipalitiesView;
	muni: NonNullable<MunicipalitiesView["filteredMunicipalities"]>[number];
}) {
	const { handleScrapeNow, scrapingIds, openEdit, setDeleteConfirmId } = view;
	return (
		<TableCell className="text-right">
			<div className="flex items-center justify-end gap-1">
				{muni.isActive &&
					muni.platform !== "manual" &&
					muni.meetingsPageUrl && (
						<Button
							variant="ghost"
							size="sm"
							onClick={() => handleScrapeNow(muni._id, muni.name)}
							disabled={scrapingIds.has(muni._id)}
							title="Scrape now"
						>
							{scrapingIds.has(muni._id) ? (
								<Loader2 className="h-4 w-4 animate-spin" />
							) : (
								<Play className="h-4 w-4" />
							)}
						</Button>
					)}
				{muni.websiteUrl && (
					<a href={muni.websiteUrl} target="_blank" rel="noopener noreferrer">
						<Button variant="ghost" size="sm">
							<ExternalLink className="h-4 w-4" />
						</Button>
					</a>
				)}
				<Button variant="ghost" size="sm" onClick={() => openEdit(muni)}>
					<Edit className="h-4 w-4" />
				</Button>
				<Button
					variant="ghost"
					size="sm"
					onClick={() => setDeleteConfirmId(muni._id)}
				>
					<Trash2 className="h-4 w-4 text-red-400" />
				</Button>
			</div>
		</TableCell>
	);
}
