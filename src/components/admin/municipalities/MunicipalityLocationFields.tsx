import type { MunicipalitiesView } from "@/components/admin/municipalities/useMunicipalityToggleActions";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function MunicipalityLocationFields({
	view,
}: {
	view: MunicipalitiesView;
}) {
	const { formId, formData, setFormData } = view;
	return (
		<div className="grid grid-cols-2 gap-4">
			<div className="space-y-2">
				<Label htmlFor={`${formId}-county`}>County</Label>
				<Input
					id={`${formId}-county`}
					value={formData.county}
					onChange={(e) =>
						setFormData((f) => ({ ...f, county: e.target.value }))
					}
					placeholder="Example County"
				/>
			</div>
			<div className="space-y-2">
				<Label htmlFor={`${formId}-population`}>Population</Label>
				<Input
					id={`${formId}-population`}
					type="number"
					value={formData.population}
					onChange={(e) =>
						setFormData((f) => ({ ...f, population: e.target.value }))
					}
					placeholder="50000"
				/>
			</div>
		</div>
	);
}
