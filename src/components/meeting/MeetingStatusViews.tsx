import { Link } from "@tanstack/react-router";
import { AlertCircle, Clock, FileText, Loader2 } from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatMeetingScheduleDate } from "@/lib/meetingDates";
import { MeetingBreadcrumb } from "./MeetingBreadcrumb";
import { MeetingHeader } from "./MeetingHeader";
import type { MeetingData } from "./meetingModel";
import { SummaryTrustPanel } from "./SummaryTrustPanel";

interface StatusViewProps {
	meeting: MeetingData;
	typeLabel: string;
}

function StatusFrame({
	meeting,
	typeLabel,
	children,
}: StatusViewProps & { children: ReactNode }) {
	return (
		<div className="min-h-screen bg-background">
			<div className="container mx-auto px-4 py-8 max-w-4xl">
				<MeetingBreadcrumb meeting={meeting} />
				<MeetingHeader meeting={meeting} typeLabel={typeLabel} />
				<SummaryTrustPanel meeting={meeting} />

				{children}
			</div>
		</div>
	);
}

export function MeetingNotFoundPage() {
	return (
		<div className="min-h-screen bg-background flex items-center justify-center">
			<motion.div
				initial={{ opacity: 0, y: 20 }}
				animate={{ opacity: 1, y: 0 }}
				className="text-center"
			>
				<div className="rounded-full bg-muted p-4 mb-4 mx-auto w-fit">
					<FileText className="h-8 w-8 text-muted-foreground" />
				</div>
				<h1 className="font-display text-2xl font-bold text-foreground mb-2">
					Meeting not found
				</h1>
				<p className="text-muted-foreground mb-6">
					The meeting you're looking for doesn't exist.
				</p>
				<Link to="/explore">
					<Button variant="outline">Back to Explore</Button>
				</Link>
			</motion.div>
		</div>
	);
}

export function NoSummaryNotice() {
	return (
		<motion.div
			initial={{ opacity: 0, y: 20 }}
			animate={{ opacity: 1, y: 0 }}
			className="flex flex-col items-center justify-center py-16 text-center"
		>
			<div className="rounded-full bg-muted p-4 mb-4">
				<FileText className="h-8 w-8 text-muted-foreground" />
			</div>
			<h2 className="font-display text-xl font-semibold text-foreground mb-2">
				No Summary Available
			</h2>
			<p className="text-muted-foreground max-w-md">
				This meeting doesn't have a summary yet.
			</p>
		</motion.div>
	);
}

export function ProcessingView({ meeting, typeLabel }: StatusViewProps) {
	return (
		<StatusFrame meeting={meeting} typeLabel={typeLabel}>
			<motion.div
				initial={{ opacity: 0, y: 20 }}
				animate={{ opacity: 1, y: 0 }}
				className="flex flex-col items-center justify-center py-16 text-center"
			>
				<div className="rounded-full bg-primary/10 p-4 mb-4">
					<Loader2 className="h-8 w-8 text-primary animate-spin" />
				</div>
				<h2 className="font-display text-xl font-semibold text-foreground mb-2">
					Analyzing Meeting
				</h2>
				<p className="text-muted-foreground max-w-md">
					Our AI is analyzing this meeting and generating a summary. This
					usually takes a couple minutes. The page will update automatically
					when ready.
				</p>
				<div className="flex items-center gap-2 mt-6 text-sm text-muted-foreground">
					<span>Extracting and summarizing</span>
					<div className="flex items-center gap-1">
						{[0, 1, 2].map((dot) => (
							<motion.span
								key={dot}
								className="h-1.5 w-1.5 rounded-full bg-primary/60"
								animate={{ opacity: [0.3, 1, 0.3] }}
								transition={{
									duration: 1.2,
									repeat: Infinity,
									delay: dot * 0.2,
								}}
							/>
						))}
					</div>
				</div>
			</motion.div>
		</StatusFrame>
	);
}

function AgendaPreview({ rawContent }: { rawContent: string }) {
	return (
		<motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
			<Card className="bg-blue-500/5 border-blue-500/20 p-6 mb-6">
				<div className="flex items-center gap-2 mb-3">
					<Clock className="h-5 w-5 text-blue-400" />
					<h2 className="font-display text-lg font-semibold text-blue-400">
						Agenda Preview
					</h2>
				</div>
				<p className="text-muted-foreground text-sm mb-4">
					This meeting hasn't taken place yet. Below is the published agenda. A
					full AI summary will be generated after the meeting date.
				</p>
				<div className="prose prose-invert prose-sm max-w-none whitespace-pre-wrap text-muted-foreground">
					{rawContent}
				</div>
			</Card>
		</motion.div>
	);
}

function UpcomingMeetingNotice({ meetingDate }: { meetingDate: number }) {
	return (
		<motion.div
			initial={{ opacity: 0, y: 20 }}
			animate={{ opacity: 1, y: 0 }}
			className="flex flex-col items-center justify-center py-16 text-center"
		>
			<div className="rounded-full bg-blue-500/10 p-4 mb-4">
				<Clock className="h-8 w-8 text-blue-400" />
			</div>
			<h2 className="font-display text-xl font-semibold text-foreground mb-2">
				Upcoming Meeting
			</h2>
			<p className="text-muted-foreground max-w-md">
				This meeting is scheduled for {formatMeetingScheduleDate(meetingDate)}.
				A summary will be generated after it takes place.
			</p>
		</motion.div>
	);
}

function QueuedNotice() {
	return (
		<motion.div
			initial={{ opacity: 0, y: 20 }}
			animate={{ opacity: 1, y: 0 }}
			className="flex flex-col items-center justify-center py-16 text-center"
		>
			<div className="rounded-full bg-amber-500/10 p-4 mb-4">
				<Clock className="h-8 w-8 text-amber-500" />
			</div>
			<h2 className="font-display text-xl font-semibold text-foreground mb-2">
				Queued for Processing
			</h2>
			<p className="text-muted-foreground max-w-md">
				This meeting is in the processing queue. We'll start as soon as capacity
				opens up.
			</p>
			<div className="mt-6 inline-flex items-center gap-2 rounded-full border border-amber-500/20 bg-amber-500/10 px-4 py-2 text-sm text-amber-500">
				<span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
				Waiting in line
			</div>
		</motion.div>
	);
}

function PendingNotice({ meeting }: { meeting: MeetingData }) {
	const isFuture = meeting.meetingDate > Date.now();
	if (isFuture && meeting.rawContent) {
		return <AgendaPreview rawContent={meeting.rawContent} />;
	}
	if (isFuture) {
		return <UpcomingMeetingNotice meetingDate={meeting.meetingDate} />;
	}
	return <QueuedNotice />;
}

export function PendingView({ meeting, typeLabel }: StatusViewProps) {
	return (
		<StatusFrame meeting={meeting} typeLabel={typeLabel}>
			<PendingNotice meeting={meeting} />
		</StatusFrame>
	);
}

interface FailedViewProps extends StatusViewProps {
	canRetry: boolean;
	isRetrying: boolean;
	retryError: string | null;
	onRetry: () => void;
}

export function FailedView({
	meeting,
	typeLabel,
	canRetry,
	isRetrying,
	retryError,
	onRetry,
}: FailedViewProps) {
	return (
		<StatusFrame meeting={meeting} typeLabel={typeLabel}>
			<motion.div
				initial={{ opacity: 0, y: 20 }}
				animate={{ opacity: 1, y: 0 }}
				className="flex flex-col items-center justify-center py-16 text-center"
			>
				<div className="rounded-full bg-red-500/10 p-4 mb-4">
					<AlertCircle className="h-8 w-8 text-red-500" />
				</div>
				<h2 className="font-display text-xl font-semibold text-foreground mb-2">
					Processing Failed
				</h2>
				<p className="text-muted-foreground max-w-md mb-4">
					We encountered an error while processing this meeting.
					{meeting.processingError && (
						<span className="block mt-2 text-sm text-red-400">
							{meeting.processingError}
						</span>
					)}
				</p>
				<div className="flex flex-col items-center gap-3">
					<Button
						onClick={onRetry}
						disabled={!canRetry || isRetrying}
						className="min-w-[160px]"
					>
						{isRetrying ? (
							<span className="flex items-center gap-2">
								<Loader2 className="h-4 w-4 animate-spin" />
								Retrying
							</span>
						) : (
							"Retry Processing"
						)}
					</Button>
					{!canRetry && (
						<span className="text-xs text-muted-foreground">
							Sign in to retry failed processing.
						</span>
					)}
					{retryError && (
						<span className="text-xs text-red-400">{retryError}</span>
					)}
				</div>
			</motion.div>
		</StatusFrame>
	);
}
