import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { useState } from "react";
import {
	FailedView,
	MeetingNotFoundPage,
	PendingView,
	ProcessingView,
} from "@/components/meeting/MeetingStatusViews";
import { MeetingSummaryView } from "@/components/meeting/MeetingSummaryView";
import { buildMeetingHead } from "@/components/meeting/meetingHead";
import {
	useMeetingRetry,
	useSummaryViewUsage,
} from "@/components/meeting/meetingHooks";
import { meetingTypeLabels } from "@/components/meeting/meetingModel";
import { MeetingDetailSkeleton } from "@/components/skeletons";
import { UsageLimitExceeded } from "@/components/UsageLimitExceeded";
import { apiClient } from "@/lib/apiClient";
import { useRead } from "@/lib/data";
import { usePublicAuthState } from "@/lib/publicAuth";
import { failDataLoader } from "@/lib/publicDataLoader";
import { publicIdentifier } from "@/lib/publicUrls";
import { api } from "../../../server/api";

export const Route = createFileRoute("/meeting/$meetingId")({
	component: MeetingDetailPage,
	pendingComponent: MeetingDetailSkeleton,
	loader: async ({ params }) => {
		try {
			const meeting = await apiClient.request(
				api.functions.meetings.queries.getWithSummaryByIdentifier,
				{
					identifier: params.meetingId,
				},
			);
			if (meeting && params.meetingId !== publicIdentifier(meeting)) {
				throw redirect({
					to: "/meeting/$meetingId",
					params: { meetingId: publicIdentifier(meeting) },
					statusCode: 301,
					replace: true,
				});
			}
			if (!meeting) {
				throw notFound();
			}
			return { meeting };
		} catch (error) {
			failDataLoader(error);
		}
	},
	head: ({ loaderData }) => buildMeetingHead(loaderData?.meeting),
	notFoundComponent: MeetingNotFoundPage,
});

function MeetingDetailPage() {
	const { meetingId } = Route.useParams();
	const loaderData = Route.useLoaderData();
	const { isAuthenticated } = usePublicAuthState();
	const [showRawContent, setShowRawContent] = useState(false);
	const queriedMeeting = useRead(
		api.functions.meetings.queries.getWithSummaryByIdentifier,
		{ identifier: meetingId },
	);
	const meeting =
		queriedMeeting === undefined ? loaderData.meeting : queriedMeeting;
	const { isRetrying, retryError, retry } = useMeetingRetry(isAuthenticated);
	const usageCheck = useSummaryViewUsage(meeting, isAuthenticated);
	if (meeting === undefined) {
		return <MeetingDetailSkeleton />;
	}
	if (meeting === null) {
		return <MeetingNotFoundPage />;
	}
	if (
		meeting.status === "summarized" &&
		meeting.summary &&
		usageCheck &&
		!usageCheck.allowed
	) {
		return (
			<UsageLimitExceeded
				title="Daily View Limit Reached"
				description="You've reached your daily limit for viewing meeting summaries."
				currentUsage={usageCheck.currentUsage}
				limit={usageCheck.limit}
				resetsAt={usageCheck.resetsAt}
				tier={usageCheck.tier as "anonymous" | "free" | "pro"}
				action="summary_view"
				signInUrl="/sign-in"
			/>
		);
	}
	const typeLabel =
		meetingTypeLabels[meeting.meetingType] ?? meeting.meetingType;
	if (meeting.status === "processing") {
		return <ProcessingView meeting={meeting} typeLabel={typeLabel} />;
	}
	if (meeting.status === "pending") {
		return <PendingView meeting={meeting} typeLabel={typeLabel} />;
	}
	if (meeting.status === "failed") {
		return (
			<FailedView
				meeting={meeting}
				typeLabel={typeLabel}
				canRetry={isAuthenticated}
				isRetrying={isRetrying}
				retryError={retryError}
				onRetry={() => retry(meeting._id)}
			/>
		);
	}
	return (
		<MeetingSummaryView
			meeting={meeting}
			typeLabel={typeLabel}
			sourceUrl={meeting.summary?.sourceUrl ?? meeting.sourceUrl}
			showRawContent={showRawContent}
			onShowRawContentChange={setShowRawContent}
		/>
	);
}
