import { Calendar, ExternalLink, FileDown, MapPin } from "lucide-react";
import { useState } from "react";
import { CoverageReliabilityBadge } from "@/components/CoverageReliabilityBadge";
import { ShareButton } from "@/components/ShareButton";
import { normalizeTopics, TopicBadge } from "@/components/TopicBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatMeetingDate } from "@/lib/meetingDates";
import { getMeetingSourceTrust } from "@/lib/meetingTrust";
import { type MeetingData, sentimentConfig } from "./meetingModel";
import { ReporterExportDialog } from "./ReporterExportDialog";

interface MeetingHeaderProps {
	meeting: MeetingData;
	typeLabel: string;
}

export function MeetingHeader({ meeting, typeLabel }: MeetingHeaderProps) {
	const sentiment = meeting.summary?.sentiment;
	const sentimentInfo = sentiment ? sentimentConfig[sentiment] : null;
	const isFutureMeeting = meeting.meetingDate > Date.now();
	const sourceTrust = getMeetingSourceTrust(meeting);
	const [showReporterExport, setShowReporterExport] = useState(false);
	const shareDescription = meeting.summary?.executiveSummary
		? `${meeting.summary.executiveSummary.slice(0, 150)}...`
		: `${typeLabel} meeting from ${meeting.municipality?.name || "local government"}`;
	return (
		<header className="mb-8">
			{/* Title */}
			<h1 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">
				{meeting.title}
			</h1>

			{/* Meta info */}
			<div className="flex flex-wrap items-center gap-3 mb-4">
				{meeting.municipality && (
					<div className="flex items-center gap-1.5 text-muted-foreground">
						<MapPin className="h-4 w-4" />
						<span>
							{meeting.municipality.name}, {meeting.municipality.state}
						</span>
					</div>
				)}
				<div className="flex items-center gap-1.5 text-muted-foreground">
					<Calendar className="h-4 w-4" />
					<span>
						{isFutureMeeting ? "Scheduled for " : ""}
						{formatMeetingDate(meeting.meetingDate)}
					</span>
				</div>
				{meeting.meetingType !== "other" && (
					<Badge variant="secondary">{typeLabel}</Badge>
				)}
				{meeting.municipality?.coverageBadge && (
					<CoverageReliabilityBadge
						badge={meeting.municipality.coverageBadge}
						showLastChecked
					/>
				)}
				{isFutureMeeting && (
					<Badge className="bg-blue-500/15 text-blue-400 border-blue-500/30">
						Upcoming — Agenda Preview
					</Badge>
				)}
				{!isFutureMeeting && sentimentInfo && sentiment !== "routine" && (
					<Badge className={sentimentInfo.className}>
						{sentimentInfo.label}
					</Badge>
				)}
			</div>

			{/* Topics and actions */}
			<div className="flex flex-wrap items-center justify-between gap-4">
				{meeting.summary?.topics && meeting.summary.topics.length > 0 && (
					<div className="flex flex-wrap gap-2">
						{normalizeTopics(meeting.summary.topics).map((topic) => (
							<TopicBadge key={topic} topic={topic} />
						))}
					</div>
				)}
				<div className="flex items-center gap-2">
					{sourceTrust.sourceUrl && (
						<a
							href={sourceTrust.sourceUrl}
							target="_blank"
							rel="noopener noreferrer"
						>
							<Button variant="outline" size="sm">
								<ExternalLink className="h-4 w-4 mr-2" />
								Source
							</Button>
						</a>
					)}
					{meeting.summary && (
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={() => setShowReporterExport(true)}
						>
							<FileDown className="h-4 w-4 mr-2" />
							Reporter export
						</Button>
					)}
					<ShareButton title={meeting.title} description={shareDescription} />
				</div>
			</div>
			{meeting.summary && (
				<ReporterExportDialog
					meeting={meeting}
					open={showReporterExport}
					onOpenChange={setShowReporterExport}
				/>
			)}
		</header>
	);
}
