import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import type { SubscriptionModalView } from "./useSubscriptionActions";

export function SubscriptionModalFooter({
	view,
}: {
	view: SubscriptionModalView;
}) {
	const {
		existingSubscription,
		handleDelete,
		handleSave,
		isDeleting,
		isSubmitting,
		onOpenChange,
	} = view;
	return (
		<DialogFooter className="flex-col-reverse sm:flex-row gap-2">
			{existingSubscription && (
				<Button
					variant="destructive"
					onClick={handleDelete}
					disabled={isDeleting || isSubmitting}
					className="sm:mr-auto"
				>
					{isDeleting ? (
						<Loader2 className="h-4 w-4 animate-spin mr-2" />
					) : (
						<Trash2 className="h-4 w-4 mr-2" />
					)}
					Unsubscribe
				</Button>
			)}
			<Button
				variant="outline"
				onClick={() => onOpenChange(false)}
				disabled={isSubmitting}
			>
				Cancel
			</Button>
			<Button onClick={handleSave} disabled={isSubmitting}>
				{isSubmitting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
				{existingSubscription ? "Save Changes" : "Subscribe"}
			</Button>
		</DialogFooter>
	);
}
