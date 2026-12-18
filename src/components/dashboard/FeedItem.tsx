import { Building2, Clock } from "lucide-react";
import { useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { meetingPath } from "@/lib/publicUrls";
import { cn } from "@/lib/utils";
import type { Id } from "../../../server/model";
import { getTimeAgo } from "./dashboardFormat";
import type { FeedItemType } from "./dashboardTypes";
import { MatchedTopics } from "./MatchedTopics";

const meetingTypeLabels: Record<string, string> = {
	city_council: "City Council",
	school_board: "School Board",
	planning_commission: "Planning Commission",
	zoning_board: "Zoning Board",
	budget_committee: "Budget Committee",
	other: "Meeting",
};

export function FeedItem({
	item,
	onMarkRead,
}: {
	item: FeedItemType;
	onMarkRead: (args: { alertId: Id<"alerts"> }) => Promise<void>;
}) {
	// Mark as read when item becomes visible
	useEffect(() => {
		if (item.isNew) {
			const timer = setTimeout(() => {
				onMarkRead({ alertId: item._id });
			}, 2000); // Mark as read after 2 seconds of being visible
			return () => clearTimeout(timer);
		}
	}, [item._id, item.isNew, onMarkRead]);
	if (!item.meeting || !item.municipality) {
		return null;
	}
	const timeAgo = getTimeAgo(item.sentAt ?? item.createdAt);
	const isAgendaPreview = item.kind === "agenda_preview";
	return (
		<a
			href={meetingPath(item.meeting)}
			className={cn(
				"block p-4 hover:bg-muted/50 transition-colors",
				item.isNew && "bg-primary/5 border-l-2 border-l-primary",
			)}
		>
			<div className="flex gap-4">
				{/* New indicator */}
				<div className="flex-shrink-0 pt-1">
					{item.isNew ? (
						<div className="h-2 w-2 rounded-full bg-primary" />
					) : (
						<div className="h-2 w-2 rounded-full bg-muted" />
					)}
				</div>

				{/* Content */}
				<div className="flex-1 min-w-0">
					<div className="flex items-start justify-between gap-2 mb-1">
						<div className="flex min-w-0 flex-wrap items-center gap-2">
							<h3 className="font-medium text-foreground truncate">
								{item.meeting.title}
							</h3>
							{isAgendaPreview && (
								<Badge variant="outline" className="text-xs">
									Agenda preview
								</Badge>
							)}
						</div>
						<span className="text-xs text-muted-foreground whitespace-nowrap flex items-center gap-1">
							<Clock className="h-3 w-3" />
							{timeAgo}
						</span>
					</div>

					<div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
						<Building2 className="h-3.5 w-3.5" />
						<span>
							{item.municipality.name}, {item.municipality.state}
						</span>
						<span className="text-border">|</span>
						<span>
							{meetingTypeLabels[item.meeting.meetingType] ??
								item.meeting.meetingType}
						</span>
					</div>

					{item.summary && (
						<p className="text-sm text-muted-foreground line-clamp-2 mb-2">
							{item.summary.executiveSummary}
						</p>
					)}

					<MatchedTopics topics={item.matchedTopics} />
				</div>
			</div>
		</a>
	);
}
