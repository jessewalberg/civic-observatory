import type { MunicipalitiesView } from "@/components/admin/municipalities/useMunicipalityToggleActions";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function MunicipalitySourceFields({
	view,
}: {
	view: MunicipalitiesView;
}) {
	const { formId, formData, setFormData } = view;
	return (
		<>
			<div className="space-y-2">
				<Label htmlFor={`${formId}-websiteUrl`}>Website URL</Label>
				<Input
					id={`${formId}-websiteUrl`}
					type="url"
					value={formData.websiteUrl}
					onChange={(e) =>
						setFormData((f) => ({ ...f, websiteUrl: e.target.value }))
					}
					placeholder="https://www.example.gov"
				/>
			</div>

			<div className="space-y-2">
				<Label htmlFor={`${formId}-meetingsPageUrl`}>Meetings Page URL</Label>
				<Input
					id={`${formId}-meetingsPageUrl`}
					type="url"
					value={formData.meetingsPageUrl}
					onChange={(e) =>
						setFormData((f) => ({
							...f,
							meetingsPageUrl: e.target.value,
						}))
					}
					placeholder="https://www.example.gov/meetings"
				/>
			</div>

			{formData.platform !== "manual" && (
				<div className="space-y-2">
					<Label htmlFor={`${formId}-frequencyHours`}>
						Scrape Frequency (hours)
					</Label>
					<Input
						id={`${formId}-frequencyHours`}
						type="number"
						value={formData.frequencyHours}
						onChange={(e) =>
							setFormData((f) => ({
								...f,
								frequencyHours: e.target.value,
							}))
						}
						placeholder="24"
					/>
				</div>
			)}

			<div className="flex items-center gap-6">
				<label className="flex items-center gap-2 cursor-pointer">
					<input
						type="checkbox"
						checked={formData.isActive}
						onChange={(e) =>
							setFormData((f) => ({ ...f, isActive: e.target.checked }))
						}
						className="rounded border-border"
					/>
					<span className="text-sm text-foreground">Active</span>
				</label>
				<label className="flex items-center gap-2 cursor-pointer">
					<input
						type="checkbox"
						checked={formData.isVerified}
						onChange={(e) =>
							setFormData((f) => ({ ...f, isVerified: e.target.checked }))
						}
						className="rounded border-border"
					/>
					<span className="text-sm text-foreground">Verified</span>
				</label>
			</div>
		</>
	);
}
