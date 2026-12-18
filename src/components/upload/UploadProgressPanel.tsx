import { CheckCircle2, Loader2 } from "lucide-react";
import { motion } from "motion/react";
import { Progress } from "@/components/ui/progress";
import type { UploadView } from "./useUploadSubmit";

export function UploadProgressPanel({ view }: { view: UploadView }) {
	const { uploadStatus, uploadProgress } = view;
	return (
		<motion.div
			initial={{ opacity: 0, height: 0 }}
			animate={{ opacity: 1, height: "auto" }}
			className="space-y-2"
		>
			<div className="flex items-center justify-between text-sm">
				<span className="text-muted-foreground flex items-center gap-2">
					{uploadStatus === "uploading" && (
						<>
							<Loader2 className="h-3 w-3 animate-spin" />
							Uploading file...
						</>
					)}
					{uploadStatus === "processing" && (
						<>
							<Loader2 className="h-3 w-3 animate-spin" />
							Processing...
						</>
					)}
					{uploadStatus === "complete" && (
						<>
							<CheckCircle2 className="h-3 w-3 text-primary" />
							Complete!
						</>
					)}
				</span>
				<span className="font-mono text-foreground">{uploadProgress}%</span>
			</div>
			<Progress value={uploadProgress} className="h-2" />
		</motion.div>
	);
}
