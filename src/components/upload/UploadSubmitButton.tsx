import { Upload } from "lucide-react";
import { LoadingButton } from "@/components/ui/loading-button";

import type { UploadView } from "./useUploadSubmit";

export function UploadSubmitButton({ view }: { view: UploadView }) {
	const {
		isSubmitting,
		uploadStatus,
		municipalityId,
		title,
		meetingType,
		meetingDate,
		uploadMode,
		content,
		file,
	} = view;
	return (
		<LoadingButton
			type="submit"
			size="lg"
			className="w-full"
			loading={isSubmitting}
			loadingText={
				uploadStatus === "uploading"
					? "Uploading file..."
					: uploadStatus === "processing"
						? "Creating meeting..."
						: "Processing..."
			}
			disabled={
				!municipalityId ||
				!title ||
				!meetingType ||
				!meetingDate ||
				(uploadMode === "paste" ? !content : !file)
			}
		>
			<Upload className="h-4 w-4 mr-2" />
			Upload Meeting
		</LoadingButton>
	);
}
