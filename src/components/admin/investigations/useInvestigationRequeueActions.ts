import { toast } from "sonner";
import type { Id } from "../../../../server/model";
import type { useInvestigationData } from "./useInvestigationData";

export function useInvestigationRequeueActions({
	selectedMunicipalityId,
	setIsBulkRequeueing,
	setBusyMeetingIds,
	setActionState,
	requeueMeeting,
	requeueMunicipality,
}: Pick<
	ReturnType<typeof useInvestigationData>,
	| "selectedMunicipalityId"
	| "setIsBulkRequeueing"
	| "setBusyMeetingIds"
	| "setActionState"
	| "requeueMeeting"
	| "requeueMunicipality"
>) {
	const handleBulkRequeue = async () => {
		if (!selectedMunicipalityId) return;
		setIsBulkRequeueing(true);
		setActionState({
			type: "running",
			message: "Requeueing candidate meetings...",
			timestamp: Date.now(),
		});
		try {
			const result = await requeueMunicipality({
				municipalityId: selectedMunicipalityId as Id<"municipalities">,
				limit: 200,
			});
			const hasFailures = (result.failedCount ?? 0) > 0;
			setActionState({
				type: hasFailures ? "error" : "success",
				message: hasFailures
					? `Queued ${result.requeuedCount}, failed ${result.failedCount} (${result.totalCandidates} candidates, ${result.scannedMeetings} scanned).`
					: `Queued ${result.requeuedCount} meetings (${result.totalCandidates} candidates, ${result.scannedMeetings} scanned).`,
				timestamp: Date.now(),
			});
			if (hasFailures) {
				toast.error(
					`Queued ${result.requeuedCount}, failed ${result.failedCount}. Check status for details.`,
				);
			} else {
				toast.success(
					`Queued ${result.requeuedCount} meetings for reprocessing`,
				);
			}
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Failed to requeue meetings";
			setActionState({
				type: "error",
				message,
				timestamp: Date.now(),
			});
			toast.error(message);
		} finally {
			setIsBulkRequeueing(false);
		}
	};
	const handleRequeueSingle = async (meetingId: Id<"meetings">) => {
		setBusyMeetingIds((prev) => new Set(prev).add(meetingId));
		setActionState({
			type: "running",
			message: "Requeueing selected meeting...",
			timestamp: Date.now(),
		});
		try {
			await requeueMeeting({
				meetingId,
			});
			setActionState({
				type: "success",
				message: "Meeting queued for reprocessing.",
				timestamp: Date.now(),
			});
			toast.success("Meeting queued for reprocessing");
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Failed to requeue meeting";
			setActionState({
				type: "error",
				message,
				timestamp: Date.now(),
			});
			toast.error(message);
		} finally {
			setBusyMeetingIds((prev) => {
				const next = new Set(prev);
				next.delete(meetingId);
				return next;
			});
		}
	};
	return { handleBulkRequeue, handleRequeueSingle };
}
