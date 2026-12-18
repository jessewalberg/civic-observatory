import { toast } from "sonner";
import { initialFormData } from "./municipalityTypes";
import type { useMunicipalityAdminData } from "./useMunicipalityAdminData";

export function useMunicipalityEditActions({
	editingId,
	setEditingId,
	deleteConfirmId,
	setDeleteConfirmId,
	formData,
	setFormData,
	setIsSubmitting,
	updateMunicipality,
	deleteMunicipality,
}: Pick<
	ReturnType<typeof useMunicipalityAdminData>,
	| "editingId"
	| "setEditingId"
	| "deleteConfirmId"
	| "setDeleteConfirmId"
	| "formData"
	| "setFormData"
	| "setIsSubmitting"
	| "updateMunicipality"
	| "deleteMunicipality"
>) {
	const handleUpdate = async () => {
		if (!editingId || !formData.name || !formData.state) {
			toast.error("Name and state are required");
			return;
		}
		setIsSubmitting(true);
		try {
			await updateMunicipality({
				id: editingId,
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
			toast.success("Municipality updated");
			setEditingId(null);
			setFormData(initialFormData);
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Failed to update";
			toast.error(message);
		} finally {
			setIsSubmitting(false);
		}
	};
	const handleDelete = async () => {
		if (!deleteConfirmId) return;
		setIsSubmitting(true);
		try {
			await deleteMunicipality({
				id: deleteConfirmId,
			});
			toast.success("Municipality deleted");
			setDeleteConfirmId(null);
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Failed to delete";
			toast.error(message);
		} finally {
			setIsSubmitting(false);
		}
	};
	return { handleUpdate, handleDelete };
}
