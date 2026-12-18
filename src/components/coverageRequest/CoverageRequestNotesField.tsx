import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { CoverageRequestFormView } from "./useCoverageRequestForm";

export function CoverageRequestNotesField({
	view,
}: {
	view: CoverageRequestFormView;
}) {
	const { formId, notes, setNotes } = view;
	return (
		<div className="space-y-2">
			<Label htmlFor={`${formId}-notes`}>Notes</Label>
			<Textarea
				id={`${formId}-notes`}
				value={notes}
				onChange={(event) => setNotes(event.target.value)}
				placeholder="Planning board minutes, school budgets, zoning hearings..."
				rows={4}
			/>
		</div>
	);
}
