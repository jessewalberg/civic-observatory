import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { publicIdentifier } from "@/lib/publicUrls";
import type { MeetingData } from "./meetingModel";

export function MeetingBreadcrumb({ meeting }: { meeting: MeetingData }) {
	return (
		<nav className="flex items-center gap-2 text-sm text-muted-foreground mb-6 flex-wrap">
			<Link to="/explore" className="hover:text-foreground transition-colors">
				Explore
			</Link>
			<ChevronRight className="h-4 w-4 flex-shrink-0" />
			{meeting.municipality && (
				<>
					<Link
						to="/explore/$municipalityId"
						params={{
							municipalityId: publicIdentifier(meeting.municipality),
						}}
						className="hover:text-foreground transition-colors"
					>
						{meeting.municipality.name}
					</Link>
					<ChevronRight className="h-4 w-4 flex-shrink-0" />
				</>
			)}
			<span className="text-foreground truncate max-w-[200px]">
				{meeting.title}
			</span>
		</nav>
	);
}
