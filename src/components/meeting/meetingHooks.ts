import { useEffect, useRef, useState } from "react";
import { useCommand, useRead } from "@/lib/data";
import { api } from "../../../server/api";
import type { Id } from "../../../server/model";

type TrackableMeeting =
	| {
			status: string;
			summary: unknown;
	  }
	| null
	| undefined;

export function useSummaryViewUsage(
	meeting: TrackableMeeting,
	isAuthenticated: boolean,
) {
	const hasTrackedView = useRef(false);
	const recordUsage = useCommand(api.functions.usage.mutations.recordUsage);
	const usageCheck = useRead(
		api.functions.usage.queries.checkLimit,
		isAuthenticated ? { action: "summary_view" } : "skip",
	);
	useEffect(() => {
		if (
			meeting?.status === "summarized" &&
			meeting.summary &&
			isAuthenticated &&
			!hasTrackedView.current &&
			usageCheck?.allowed !== false
		) {
			hasTrackedView.current = true;
			recordUsage({
				action: "summary_view",
				windowType: "day",
			}).catch(() => {});
		}
	}, [isAuthenticated, meeting, recordUsage, usageCheck]);
	return usageCheck;
}

export function useMeetingRetry(isAuthenticated: boolean) {
	const [isRetrying, setIsRetrying] = useState(false);
	const [retryError, setRetryError] = useState<string | null>(null);
	const retryProcessing = useCommand(
		api.functions.meetings.mutations.retryProcessing,
	);
	const retry = async (meetingId: Id<"meetings">) => {
		if (!isAuthenticated || isRetrying) return;
		setIsRetrying(true);
		setRetryError(null);
		try {
			await retryProcessing({ meetingId });
		} catch (error) {
			setRetryError(
				error instanceof Error ? error.message : "Failed to retry processing",
			);
		} finally {
			setIsRetrying(false);
		}
	};
	return { isRetrying, retryError, retry };
}
