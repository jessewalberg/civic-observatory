import type { Id } from "../../../server/model";
import type { useUploadState } from "./useUploadState";

export function useUploadProgress({
	setContent,
	setFile,
	setUploadProgress,
	fileInputRef,
}: Pick<
	ReturnType<typeof useUploadState>,
	"setContent" | "setFile" | "setUploadProgress" | "fileInputRef"
>) {
	const uploadFileWithProgress = (
		file: File,
		uploadUrl: string,
	): Promise<Id<"_storage">> => {
		return new Promise((resolve, reject) => {
			const xhr = new XMLHttpRequest();
			xhr.upload.addEventListener("progress", (event) => {
				if (event.lengthComputable) {
					const percentComplete = Math.round(
						(event.loaded / event.total) * 100,
					);
					setUploadProgress(percentComplete);
				}
			});
			xhr.addEventListener("load", () => {
				if (xhr.status >= 200 && xhr.status < 300) {
					try {
						const response = JSON.parse(xhr.responseText);
						resolve(response.documentId as Id<"_storage">);
					} catch {
						reject(new Error("Invalid response from storage"));
					}
				} else {
					reject(new Error(`Upload failed with status ${xhr.status}`));
				}
			});
			xhr.addEventListener("error", () => {
				reject(new Error("Upload failed"));
			});
			xhr.addEventListener("abort", () => {
				reject(new Error("Upload cancelled"));
			});
			xhr.open("POST", uploadUrl);
			xhr.send(file);
		});
	};
	const clearFile = () => {
		setFile(null);
		setContent("");
		if (fileInputRef.current) {
			fileInputRef.current.value = "";
		}
	};
	return { uploadFileWithProgress, clearFile };
}
