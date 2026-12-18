import { type Topic, TopicBadge } from "@/components/TopicBadge";

export function MeetingCardTopics({
	displayTopics,
	hasMoreTopics,
	totalTopics,
}: {
	displayTopics: string[];
	hasMoreTopics: boolean;
	totalTopics: number;
}) {
	if (displayTopics.length === 0) {
		return null;
	}
	return (
		<div className="flex flex-wrap items-center gap-1.5">
			{displayTopics.map((topic) => (
				<TopicBadge key={topic} topic={topic as Topic} className="text-xs" />
			))}
			{hasMoreTopics && (
				<span className="text-xs text-muted-foreground">
					+{totalTopics - 3} more
				</span>
			)}
		</div>
	);
}
