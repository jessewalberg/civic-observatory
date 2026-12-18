import { motion } from "motion/react";
import type { MunicipalityDetailView } from "./useMunicipalityDetailData";

export function MeetingResultCount({
	view,
	meetingsData,
}: {
	view: MunicipalityDetailView;
	meetingsData: NonNullable<MunicipalityDetailView["meetingsData"]>;
}) {
	const { hasActiveFilters } = view;
	return (
		<motion.p
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			className="text-sm text-muted-foreground mb-6"
		>
			Showing{" "}
			{meetingsData.meetings.length === meetingsData.totalCount
				? meetingsData.totalCount
				: `${meetingsData.meetings.length} of ${meetingsData.totalCount}`}{" "}
			meetings
			{hasActiveFilters && " (filtered)"}
		</motion.p>
	);
}
