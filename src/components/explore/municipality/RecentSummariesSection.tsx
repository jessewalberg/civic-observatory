import { Link } from "@tanstack/react-router";
import { formatMeetingDate } from "@/lib/meetingDates";
import { publicIdentifier } from "@/lib/publicUrls";

import type { MunicipalityDetailView } from "./useMunicipalityDetailData";

export function RecentSummariesSection({
	view,
}: {
	view: MunicipalityDetailView;
}) {
	const { recentSummariesHeadingId, recentSummaries } = view;
	return (
		<section
			aria-labelledby={recentSummariesHeadingId}
			className="border-b border-border bg-surface/30"
		>
			<div className="container mx-auto px-4 py-8">
				<h2
					id={recentSummariesHeadingId}
					className="font-display text-2xl font-semibold text-foreground mb-4"
				>
					Recent summaries
				</h2>
				<ul className="space-y-4">
					{recentSummaries.map((meeting) => (
						<li key={meeting._id}>
							<Link
								to="/meeting/$meetingId"
								params={{
									meetingId: publicIdentifier(meeting),
								}}
								className="block rounded-lg border border-border bg-card p-4 hover:border-primary/40 transition-colors"
							>
								<div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
									<h3 className="font-medium text-foreground">
										{meeting.title}
									</h3>
									<time
										dateTime={new Date(meeting.meetingDate).toISOString()}
										className="text-sm text-muted-foreground shrink-0"
									>
										{formatMeetingDate(meeting.meetingDate)}
									</time>
								</div>
							</Link>
						</li>
					))}
				</ul>
			</div>
		</section>
	);
}
