import { Upload } from "lucide-react";

import type { UploadView } from "./useUploadSubmit";

export function UploadHeader({ view }: { view: UploadView }) {
	const { usageCheck } = view;
	return (
		<div className="text-center mb-8">
			<div className="rounded-full bg-primary/10 p-3 mb-4 mx-auto w-fit">
				<Upload className="h-6 w-6 text-primary" />
			</div>
			<h1 className="font-display text-3xl font-bold text-foreground mb-2">
				Upload Meeting
			</h1>
			<p className="text-muted-foreground">
				Upload a meeting document and we'll generate an AI summary.
			</p>
			{usageCheck && usageCheck.limit !== -1 && (
				<p className="text-sm text-muted-foreground mt-2">
					{usageCheck.remaining} of {usageCheck.limit} uploads remaining this
					month
				</p>
			)}
		</div>
	);
}
