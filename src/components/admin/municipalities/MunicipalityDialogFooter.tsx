import { Loader2 } from "lucide-react";
import { initialFormData } from "@/components/admin/municipalities/municipalityTypes";
import type { MunicipalitiesView } from "@/components/admin/municipalities/useMunicipalityToggleActions";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";

export function MunicipalityDialogFooter({
	view,
}: {
	view: MunicipalitiesView;
}) {
	const {
		setIsCreateOpen,
		setEditingId,
		setFormData,
		editingId,
		handleUpdate,
		handleCreate,
		isSubmitting,
	} = view;
	return (
		<DialogFooter>
			<Button
				variant="outline"
				onClick={() => {
					setIsCreateOpen(false);
					setEditingId(null);
					setFormData(initialFormData);
				}}
			>
				Cancel
			</Button>
			<Button
				onClick={editingId ? handleUpdate : handleCreate}
				disabled={isSubmitting}
			>
				{isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
				{editingId ? "Save Changes" : "Create"}
			</Button>
		</DialogFooter>
	);
}
