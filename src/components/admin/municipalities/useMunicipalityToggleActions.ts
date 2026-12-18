import { toast } from "sonner";
import type { Id } from "../../../../server/model";
import type { useMunicipalityAdminData } from "./useMunicipalityAdminData";
import type { useMunicipalityCreateAndScrape } from "./useMunicipalityCreateAndScrape";
import type { useMunicipalityEditActions } from "./useMunicipalityEditActions";

export function useMunicipalityToggleActions({
	setEditingId,
	setFormData,
	municipalities,
	toggleActive,
	verifyMunicipality,
}: Pick<
	ReturnType<typeof useMunicipalityAdminData>,
	| "setEditingId"
	| "setFormData"
	| "municipalities"
	| "toggleActive"
	| "verifyMunicipality"
>) {
	const handleToggleActive = async (id: Id<"municipalities">) => {
		try {
			await toggleActive({ id });
			toast.success("Status updated");
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Failed to update";
			toast.error(message);
		}
	};
	const handleToggleVerified = async (
		id: Id<"municipalities">,
		verified: boolean,
	) => {
		try {
			await verifyMunicipality({
				id,
				verified: !verified,
			});
			toast.success("Verification updated");
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Failed to update";
			toast.error(message);
		}
	};
	const openEdit = (muni: NonNullable<typeof municipalities>[0]) => {
		setFormData({
			name: muni.name,
			state: muni.state,
			county: muni.county ?? "",
			population: muni.population?.toString() ?? "",
			timezone: muni.timezone ?? "America/New_York",
			websiteUrl: muni.websiteUrl ?? "",
			meetingsPageUrl: muni.meetingsPageUrl ?? "",
			platform: muni.platform,
			frequencyHours: muni.scrapeConfig?.frequencyHours?.toString() ?? "24",
			isActive: muni.isActive,
			isVerified: muni.isVerified,
		});
		setEditingId(muni._id);
	};
	return { handleToggleActive, handleToggleVerified, openEdit };
}

export type MunicipalitiesView = ReturnType<typeof useMunicipalityAdminData> &
	ReturnType<typeof useMunicipalityCreateAndScrape> &
	ReturnType<typeof useMunicipalityEditActions> &
	ReturnType<typeof useMunicipalityToggleActions>;
