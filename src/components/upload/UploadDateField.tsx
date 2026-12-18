import { Calendar } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import type { UploadView } from "./useUploadSubmit";

export function UploadDateField({ view }: { view: UploadView }) {
	const { formId, meetingDate, setMeetingDate } = view;
	return (
		<div className="space-y-2">
			<Label
				htmlFor={`${formId}-meetingDate`}
				className="flex items-center gap-2"
			>
				<Calendar className="h-4 w-4" />
				Date *
			</Label>
			<Input
				id={`${formId}-meetingDate`}
				type="date"
				value={meetingDate}
				onChange={(e) => setMeetingDate(e.target.value)}
			/>
		</div>
	);
}
