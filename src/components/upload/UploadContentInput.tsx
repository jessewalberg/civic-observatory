import { UploadCharacterCount } from "./UploadCharacterCount";
import { UploadFileDropZone } from "./UploadFileDropZone";
import { UploadModeToggle } from "./UploadModeToggle";
import { UploadPasteInput } from "./UploadPasteInput";
import type { UploadView } from "./useUploadSubmit";

export function UploadContentInput({ view }: { view: UploadView }) {
	const { uploadMode, content } = view;
	return (
		<div className="space-y-4">
			<UploadModeToggle view={view} />

			{uploadMode === "file" ? (
				<UploadFileDropZone view={view} />
			) : (
				<UploadPasteInput view={view} />
			)}

			{uploadMode === "paste" && content && (
				<UploadCharacterCount content={content} />
			)}
		</div>
	);
}
