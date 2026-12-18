import { MeetingCardSkeleton } from "@/components/MeetingCard";
import { MEETING_SKELETON_KEYS } from "./municipalityDetailConstants";

export function MeetingLoadingList() {
	return (
		<div className="space-y-4">
			{MEETING_SKELETON_KEYS.map((key) => (
				<MeetingCardSkeleton key={key} />
			))}
		</div>
	);
}
