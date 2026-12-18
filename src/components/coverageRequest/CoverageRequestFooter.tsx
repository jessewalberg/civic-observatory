import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import type { CoverageRequestFormView } from "./useCoverageRequestForm";

export function CoverageRequestFooter({
	view,
	onOpenChange,
}: {
	view: CoverageRequestFormView;
	onOpenChange: (open: boolean) => void;
}) {
	const { isSubmitting } = view;
	return (
		<DialogFooter>
			<Button
				type="button"
				variant="outline"
				onClick={() => onOpenChange(false)}
				disabled={isSubmitting}
			>
				Cancel
			</Button>
			<Button type="submit" disabled={isSubmitting}>
				{isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
				Save request
			</Button>
		</DialogFooter>
	);
}
