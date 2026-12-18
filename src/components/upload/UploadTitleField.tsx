import { FileText } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import type { UploadView } from "./useUploadSubmit";

export function UploadTitleField({ view }: { view: UploadView }) {
	const { formId, title, setTitle } = view;
	return (
		<div className="space-y-2">
			<Label htmlFor={`${formId}-title`} className="flex items-center gap-2">
				<FileText className="h-4 w-4" />
				Meeting Title *
			</Label>
			<Input
				id={`${formId}-title`}
				value={title}
				onChange={(e) => setTitle(e.target.value)}
				placeholder="e.g., City Council Regular Meeting"
			/>
		</div>
	);
}
