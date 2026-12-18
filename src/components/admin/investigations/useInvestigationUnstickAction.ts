import { toast } from "sonner";
import type { Id } from "../../../../server/model";
import type { useInvestigationData } from "./useInvestigationData";
import type { useInvestigationRequeueActions } from "./useInvestigationRequeueActions";

export function useInvestigationUnstickAction({
	selectedMunicipalityId,
	setActionState,
	unstickProcessing,
}: Pick<
	ReturnType<typeof useInvestigationData>,
	"selectedMunicipalityId" | "setActionState" | "unstickProcessing"
>) {
	const handleUnstickProcessing = async () => {
		if (!selectedMunicipalityId) return;
		setActionState({
			type: "running",
			message: "Resetting stuck processing meetings to pending...",
			timestamp: Date.now(),
		});
		try {
			const result = await unstickProcessing({
				municipalityId: selectedMunicipalityId as Id<"municipalities">,
				olderThanMinutes: 0,
				limit: 500,
			});
			const hasFailures = (result.failedCount ?? 0) > 0;
			setActionState({
				type: hasFailures ? "error" : "success",
				message: `Reset ${result.requeuedCount}/${result.selectedCount} processing meetings to pending (failures: ${result.failedCount}).`,
				timestamp: Date.now(),
			});
			if (hasFailures) {
				toast.error(
					`Reset ${result.requeuedCount}, failed ${result.failedCount}.`,
				);
			} else {
				toast.success(
					`Reset ${result.requeuedCount} processing meetings to pending.`,
				);
			}
		} catch (error) {
			const message =
				error instanceof Error
					? error.message
					: "Failed to reset processing meetings";
			setActionState({
				type: "error",
				message,
				timestamp: Date.now(),
			});
			toast.error(message);
		}
	};
	return { handleUnstickProcessing };
}

export type InvestigationsView = ReturnType<typeof useInvestigationData> &
	ReturnType<typeof useInvestigationRequeueActions> &
	ReturnType<typeof useInvestigationUnstickAction>;
