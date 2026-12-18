import { ChevronDown } from "lucide-react";
import { motion } from "motion/react";
import { MeetingCard } from "@/components/MeetingCard";
import { Button } from "@/components/ui/button";
import type { MunicipalityDetailView } from "./useMunicipalityDetailData";

export function MeetingList({
	view,
	meetingsData,
}: {
	view: MunicipalityDetailView;
	meetingsData: NonNullable<MunicipalityDetailView["meetingsData"]>;
}) {
	const { municipalityCoverageBadge, loadMore } = view;
	return (
		<motion.div
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			transition={{ delay: 0.1 }}
			className="space-y-4"
		>
			{meetingsData.meetings.map((meeting, index) => (
				<motion.div
					key={meeting._id}
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ delay: index * 0.05, duration: 0.3 }}
				>
					<MeetingCard
						id={meeting._id}
						slug={meeting.slug}
						title={meeting.title}
						meetingDate={meeting.meetingDate}
						meetingType={meeting.meetingType}
						status={meeting.status}
						topics={meeting.summary?.topics}
						summaryPreview={meeting.summary?.executiveSummary}
						coverageBadge={municipalityCoverageBadge}
					/>
				</motion.div>
			))}

			{/* Load More Button */}
			{meetingsData.hasMore && (
				<motion.div
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					className="flex justify-center pt-4"
				>
					<Button variant="outline" onClick={loadMore} className="gap-2">
						<ChevronDown className="h-4 w-4" />
						Load More Meetings
					</Button>
				</motion.div>
			)}
		</motion.div>
	);
}
