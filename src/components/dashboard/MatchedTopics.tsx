import { Badge } from "@/components/ui/badge";

export function MatchedTopics({ topics }: { topics: string[] }) {
	if (topics.length === 0) {
		return null;
	}
	return (
		<div className="flex flex-wrap gap-1">
			{topics.slice(0, 3).map((topic) => (
				<Badge key={topic} variant="secondary" className="text-xs">
					{topic}
				</Badge>
			))}
			{topics.length > 3 && (
				<Badge variant="outline" className="text-xs">
					+{topics.length - 3}
				</Badge>
			)}
		</div>
	);
}
