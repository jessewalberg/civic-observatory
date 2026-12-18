import { toast } from "sonner";
import { filterMunicipalities } from "@/components/admin/municipalities/municipalityFilterPredicates";
import type { Id } from "../../../../server/model";
import { initialFormData } from "./municipalityTypes";
import type { useMunicipalityAdminData } from "./useMunicipalityAdminData";

export function useMunicipalityCreateAndScrape({
	searchQuery,
	filterPlatform,
	filterStatus,
	filterScrapeStatus,
	setScrapingIds,
	setIsCreateOpen,
	formData,
	setFormData,
	setIsSubmitting,
	municipalities,
	createMunicipality,
	triggerScrape,
}: Pick<
	ReturnType<typeof useMunicipalityAdminData>,
	| "searchQuery"
	| "filterPlatform"
	| "filterStatus"
	| "filterScrapeStatus"
	| "setScrapingIds"
	| "setIsCreateOpen"
	| "formData"
	| "setFormData"
	| "setIsSubmitting"
	| "municipalities"
	| "createMunicipality"
	| "triggerScrape"
>) {
	const handleScrapeNow = async (
		municipalityId: Id<"municipalities">,
		name: string,
	) => {
		setScrapingIds((prev) => new Set(prev).add(municipalityId));
		try {
			await triggerScrape({ municipalityId });
			toast.success(`Scrape started for ${name}`);
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Failed to trigger scrape";
			toast.error(message);
		} finally {
			setScrapingIds((prev) => {
				const next = new Set(prev);
				next.delete(municipalityId);
				return next;
			});
		}
	};
	const filteredMunicipalities = filterMunicipalities(municipalities, {
		searchQuery,
		filterPlatform,
		filterStatus,
		filterScrapeStatus,
	});
	const handleCreate = async () => {
		if (!formData.name || !formData.state) {
			toast.error("Name and state are required");
			return;
		}
		setIsSubmitting(true);
		try {
			await createMunicipality({
				name: formData.name,
				state: formData.state,
				county: formData.county || undefined,
				population: formData.population
					? parseInt(formData.population, 10)
					: undefined,
				timezone: formData.timezone || undefined,
				websiteUrl: formData.websiteUrl || undefined,
				meetingsPageUrl: formData.meetingsPageUrl || undefined,
				platform: formData.platform,
				scrapeConfig:
					formData.platform !== "manual"
						? {
								frequencyHours: parseInt(formData.frequencyHours, 10) || 24,
							}
						: undefined,
				isActive: formData.isActive,
				isVerified: formData.isVerified,
			});
			toast.success("Municipality created");
			setIsCreateOpen(false);
			setFormData(initialFormData);
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Failed to create";
			toast.error(message);
		} finally {
			setIsSubmitting(false);
		}
	};
	return { handleScrapeNow, filteredMunicipalities, handleCreate };
}
