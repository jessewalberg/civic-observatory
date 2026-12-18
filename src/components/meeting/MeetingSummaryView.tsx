import { ChevronDown, ChevronRight, ChevronUp, FileText } from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { MeetingBreadcrumb } from "./MeetingBreadcrumb";
import { MeetingHeader } from "./MeetingHeader";
import { NoSummaryNotice } from "./MeetingStatusViews";
import type { MeetingData } from "./meetingModel";
import {
	DecisionCard,
	DiscussionTopics,
	PublicCommentsCard,
	SectionSourceReference,
} from "./SummaryCards";
import { SummaryMetadataPanel } from "./SummaryMetadataPanel";
import { SummaryTrustPanel } from "./SummaryTrustPanel";

type MeetingSummary = NonNullable<MeetingData["summary"]>;

function SectionHeading({ children }: { children: ReactNode }) {
	return (
		<h2 className="font-display text-2xl font-semibold text-foreground mb-4 flex items-center gap-2">
			<span className="w-1 h-6 bg-primary rounded-full" />
			{children}
		</h2>
	);
}

function KeyDecisionsSection({
	summary,
	sourceUrl,
}: {
	summary: MeetingSummary;
	sourceUrl?: string;
}) {
	if (summary.keyDecisions.length === 0) return null;
	return (
		<section>
			<SectionHeading>Key Decisions</SectionHeading>
			<SectionSourceReference sourceUrl={sourceUrl} />
			<div className="space-y-4">
				{summary.keyDecisions.map((decision) => (
					<DecisionCard
						key={`${decision.title}-${decision.description}`}
						decision={decision}
					/>
				))}
			</div>
		</section>
	);
}

function DiscussionTopicsSection({ summary }: { summary: MeetingSummary }) {
	if (summary.discussionTopics.length === 0) return null;
	return (
		<section>
			<SectionHeading>Discussion Topics</SectionHeading>
			<DiscussionTopics topics={summary.discussionTopics} />
		</section>
	);
}

function PublicCommentsSection({ summary }: { summary: MeetingSummary }) {
	const comments = summary.publicComments;
	if (!comments || !(comments.count > 0)) return null;
	return (
		<section>
			<SectionHeading>Public Comments</SectionHeading>
			<PublicCommentsCard comments={comments} />
		</section>
	);
}

function UpcomingItemsSection({
	summary,
	sourceUrl,
}: {
	summary: MeetingSummary;
	sourceUrl?: string;
}) {
	if (summary.upcomingItems.length === 0) return null;
	return (
		<section>
			<SectionHeading>Upcoming Items</SectionHeading>
			<SectionSourceReference sourceUrl={sourceUrl} />
			<Card className="divide-y divide-border">
				{summary.upcomingItems.map((item) => (
					<div
						key={`${item.title}-${item.expectedDate ?? "unscheduled"}`}
						className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
					>
						<div className="flex items-center gap-3">
							<ChevronRight className="h-4 w-4 text-primary" />
							<span className="text-foreground">{item.title}</span>
						</div>
						{item.expectedDate && (
							<span className="text-sm text-muted-foreground">
								{item.expectedDate}
							</span>
						)}
					</div>
				))}
			</Card>
		</section>
	);
}

function RawContentSection({
	rawContent,
	open,
	onOpenChange,
}: {
	rawContent: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	return (
		<section>
			<Collapsible open={open} onOpenChange={onOpenChange}>
				<CollapsibleTrigger asChild>
					<Button variant="outline" className="w-full justify-between">
						<span className="flex items-center gap-2">
							<FileText className="h-4 w-4" />
							View Raw Meeting Content
						</span>
						{open ? (
							<ChevronUp className="h-4 w-4" />
						) : (
							<ChevronDown className="h-4 w-4" />
						)}
					</Button>
				</CollapsibleTrigger>
				<CollapsibleContent>
					<Card className="mt-4 max-h-96 overflow-auto">
						<pre className="text-sm text-muted-foreground whitespace-pre-wrap font-mono">
							{rawContent}
						</pre>
					</Card>
				</CollapsibleContent>
			</Collapsible>
		</section>
	);
}

interface SummarizedBodyProps {
	meeting: MeetingData;
	summary: MeetingSummary;
	sourceUrl?: string;
	showRawContent: boolean;
	onShowRawContentChange: (open: boolean) => void;
}

function SummarizedBody({
	meeting,
	summary,
	sourceUrl,
	showRawContent,
	onShowRawContentChange,
}: SummarizedBodyProps) {
	return (
		<div className="space-y-10">
			<SummaryMetadataPanel meeting={meeting} />

			<section>
				<p className="text-lg md:text-xl text-foreground leading-relaxed font-light">
					{summary.executiveSummary}
				</p>
			</section>

			<KeyDecisionsSection summary={summary} sourceUrl={sourceUrl} />
			<DiscussionTopicsSection summary={summary} />
			<PublicCommentsSection summary={summary} />
			<UpcomingItemsSection summary={summary} sourceUrl={sourceUrl} />

			{meeting.rawContent && (
				<RawContentSection
					rawContent={meeting.rawContent}
					open={showRawContent}
					onOpenChange={onShowRawContentChange}
				/>
			)}
		</div>
	);
}

interface MeetingSummaryViewProps {
	meeting: MeetingData;
	typeLabel: string;
	sourceUrl?: string;
	showRawContent: boolean;
	onShowRawContentChange: (open: boolean) => void;
}

export function MeetingSummaryView({
	meeting,
	typeLabel,
	sourceUrl,
	showRawContent,
	onShowRawContentChange,
}: MeetingSummaryViewProps) {
	return (
		<div className="min-h-screen bg-background">
			<div className="container mx-auto px-4 py-8 max-w-4xl">
				<MeetingBreadcrumb meeting={meeting} />

				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.4 }}
				>
					<MeetingHeader meeting={meeting} typeLabel={typeLabel} />
					<SummaryTrustPanel meeting={meeting} />

					{meeting.summary ? (
						<SummarizedBody
							meeting={meeting}
							summary={meeting.summary}
							sourceUrl={sourceUrl}
							showRawContent={showRawContent}
							onShowRawContentChange={onShowRawContentChange}
						/>
					) : (
						<NoSummaryNotice />
					)}
				</motion.div>
			</div>
		</div>
	);
}
