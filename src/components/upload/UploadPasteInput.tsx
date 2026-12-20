import { Textarea } from "@/components/ui/textarea";
import type { UploadView } from "./useUploadSubmit";

export function UploadPasteInput({ view }: { view: UploadView }) {
	const { content, setContent } = view;
	return (
		<Textarea
			value={content}
			onChange={(e) => setContent(e.target.value)}
			placeholder="Paste the meeting minutes or transcript here..."
			className="min-h-[200px] font-mono text-sm"
		/>
	);
}
