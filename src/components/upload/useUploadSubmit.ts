import { toast } from "sonner";
import type { Id } from "../../../server/model";
import type { MeetingType } from "./uploadTypes";
import type { useUploadFileHandlers } from "./useUploadFileHandlers";
import type { useUploadProgress } from "./useUploadProgress";
import type { useUploadState } from "./useUploadState";

export function useUploadSubmit({
	municipalityId,
	title,
	meetingType,
	meetingDate,
	content,
	file,
	setIsSubmitting,
	uploadMode,
	setUploadProgress,
	setUploadStatus,
	createMeeting,
	getUploadUrl,
	uploadFileWithProgress,
}: Pick<
	ReturnType<typeof useUploadState>,
	| "municipalityId"
	| "title"
	| "meetingType"
	| "meetingDate"
	| "content"
	| "file"
	| "setIsSubmitting"
	| "uploadMode"
	| "setUploadProgress"
	| "setUploadStatus"
	| "createMeeting"
	| "getUploadUrl"
> &
	Pick<ReturnType<typeof useUploadProgress>, "uploadFileWithProgress">) {
	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!municipalityId || !title || !meetingType || !meetingDate) {
			toast.error("Please fill in all required fields");
			return;
		}
		// For paste mode, we need content; for file mode, we need a file
		if (uploadMode === "paste") {
			if (!content) {
				toast.error("Please paste meeting content");
				return;
			}
			if (content.length < 100) {
				toast.error("Content is too short. Please provide more text.");
				return;
			}
			if (content.length > 50000) {
				toast.error("Content is too long. Maximum is 50,000 characters.");
				return;
			}
		} else if (!file) {
			toast.error("Please select a file to upload");
			return;
		}
		setIsSubmitting(true);
		setUploadProgress(0);
		setUploadStatus("idle");
		try {
			let documentId: Id<"_storage"> | undefined;
			if (file && uploadMode === "file") {
				setUploadStatus("uploading");
				const uploadUrl = await getUploadUrl({});
				// Step 2: Upload file with progress tracking
				documentId = await uploadFileWithProgress(file, uploadUrl);
				setUploadProgress(100);
				setUploadStatus("processing");
			}
			// Step 3: Create the meeting record
			const meetingId = await createMeeting({
				municipalityId: municipalityId as Id<"municipalities">,
				title,
				meetingType: meetingType as MeetingType,
				meetingDate: new Date(meetingDate).getTime(),
				// Use rawContent for paste mode, documentStorageId for file mode
				rawContent: uploadMode === "paste" ? content : undefined,
				documentId,
			});
			setUploadStatus("complete");
			toast.success("Meeting uploaded! AI summarization started.");
			// Use window.location for navigation until route tree is regenerated
			window.location.href = `/meeting/${meetingId}`;
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Failed to upload meeting";
			toast.error(message);
			setUploadStatus("idle");
		} finally {
			setIsSubmitting(false);
		}
	};
	return { handleSubmit };
}

export type UploadView = ReturnType<typeof useUploadState> &
	ReturnType<typeof useUploadFileHandlers> &
	ReturnType<typeof useUploadProgress> &
	ReturnType<typeof useUploadSubmit>;
