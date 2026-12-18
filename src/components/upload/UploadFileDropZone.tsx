import { CheckCircle2, FileUp, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { UploadProgressPanel } from "./UploadProgressPanel";
import { formatFileSize } from "./uploadFormat";
import type { UploadView } from "./useUploadSubmit";

export function UploadFileDropZone({ view }: { view: UploadView }) {
	const {
		formId,
		handleDrop,
		isSubmitting,
		file,
		fileInputRef,
		handleFileChange,
		clearFile,
		uploadStatus,
	} = view;
	return (
		<div className="space-y-3">
			<label
				htmlFor={`${formId}-file-upload`}
				onDrop={handleDrop}
				onDragOver={(e) => e.preventDefault()}
				className={cn(
					"border-2 border-dashed rounded-lg p-8 text-center transition-colors block",
					isSubmitting ? "cursor-not-allowed opacity-60" : "cursor-pointer",
					file
						? "border-primary bg-primary/5"
						: "border-border hover:border-primary/50",
				)}
			>
				<input
					ref={fileInputRef}
					type="file"
					accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
					onChange={handleFileChange}
					className="hidden"
					id={`${formId}-file-upload`}
					disabled={isSubmitting}
				/>

				{file ? (
					<div className="flex items-center justify-center gap-3">
						<CheckCircle2 className="h-5 w-5 text-primary" />
						<span className="text-foreground">{file.name}</span>
						<span className="text-sm text-muted-foreground">
							({formatFileSize(file.size)})
						</span>
						{!isSubmitting && (
							<button
								type="button"
								onClick={(e) => {
									e.preventDefault();
									clearFile();
								}}
								className="p-1 hover:bg-muted rounded"
							>
								<X className="h-4 w-4 text-muted-foreground" />
							</button>
						)}
					</div>
				) : (
					<div className="cursor-pointer">
						<FileUp className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
						<p className="text-foreground mb-1">
							Drop a file here or click to upload
						</p>
						<p className="text-sm text-muted-foreground">
							PDF, DOCX, or TXT (max 10MB)
						</p>
					</div>
				)}
			</label>

			{/* Upload Progress */}
			{isSubmitting && uploadStatus !== "idle" && (
				<UploadProgressPanel view={view} />
			)}
		</div>
	);
}
