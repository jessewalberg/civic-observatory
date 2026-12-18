import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";

import type { MunicipalitiesView } from "./useMunicipalityToggleActions";

export function DeleteMunicipalityDialog({
	view,
}: {
	view: MunicipalitiesView;
}) {
	const { deleteConfirmId, setDeleteConfirmId, handleDelete, isSubmitting } =
		view;
	return (
		<Dialog
			open={deleteConfirmId !== null}
			onOpenChange={(open) => !open && setDeleteConfirmId(null)}
		>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Delete Municipality</DialogTitle>
					<DialogDescription>
						Are you sure you want to delete this municipality? This action
						cannot be undone. If this municipality has meetings, you must
						deactivate it instead.
					</DialogDescription>
				</DialogHeader>
				<DialogFooter>
					<Button variant="outline" onClick={() => setDeleteConfirmId(null)}>
						Cancel
					</Button>
					<Button
						variant="destructive"
						onClick={handleDelete}
						disabled={isSubmitting}
					>
						{isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
						Delete
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
