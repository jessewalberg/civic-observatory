import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { UploadView } from "./useUploadSubmit";

export function UploadModeToggle({ view }: { view: UploadView }) {
	const { setUploadMode, uploadMode } = view;
	return (
		<div className="flex items-center gap-2">
			<Label>Meeting Content *</Label>
			<div className="flex bg-muted rounded-lg p-1 ml-auto">
				<button
					type="button"
					onClick={() => setUploadMode("file")}
					className={cn(
						"px-3 py-1 text-sm rounded-md transition-colors",
						uploadMode === "file"
							? "bg-background text-foreground shadow-sm"
							: "text-muted-foreground hover:text-foreground",
					)}
				>
					Upload File
				</button>
				<button
					type="button"
					onClick={() => setUploadMode("paste")}
					className={cn(
						"px-3 py-1 text-sm rounded-md transition-colors",
						uploadMode === "paste"
							? "bg-background text-foreground shadow-sm"
							: "text-muted-foreground hover:text-foreground",
					)}
				>
					Paste Text
				</button>
			</div>
		</div>
	);
}
