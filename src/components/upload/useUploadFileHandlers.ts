import { toast } from "sonner";
import type { useUploadState } from "./useUploadState";

export function useUploadFileHandlers({
	setFile,
	isSubmitting,
	fileInputRef,
}: Pick<
	ReturnType<typeof useUploadState>,
	"setFile" | "isSubmitting" | "fileInputRef"
>) {
	const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const selectedFile = e.target.files?.[0];
		if (!selectedFile) return;
		// Validate file type
		const validTypes = [
			"application/pdf",
			"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
			"text/plain",
		];
		if (!validTypes.includes(selectedFile.type)) {
			toast.error("Invalid file type. Please upload PDF, DOCX, or TXT files.");
			return;
		}
		// Validate file size (10MB max)
		if (selectedFile.size > 10 * 1024 * 1024) {
			toast.error("File too large. Maximum size is 10MB.");
			return;
		}
		setFile(selectedFile);
	};
	const handleDrop = (e: React.DragEvent) => {
		e.preventDefault();
		if (isSubmitting) return;
		const droppedFile = e.dataTransfer.files[0];
		if (droppedFile) {
			const input = fileInputRef.current;
			if (input) {
				const dt = new DataTransfer();
				dt.items.add(droppedFile);
				input.files = dt.files;
				handleFileChange({
					target: input,
				} as React.ChangeEvent<HTMLInputElement>);
			}
		}
	};
	return { handleFileChange, handleDrop };
}
