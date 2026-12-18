import { toast } from "sonner";
import type { Id } from "../../../../server/model";
import type {
	CoverageRequest,
	CoverageRequestPriority,
	CoverageRequestStatus,
} from "./requestTypes";
import type { useCoverageRequestData } from "./useCoverageRequestData";

export function useCoverageRequestActions({
	setUpdatingIds,
	updateStatus,
	seedMunicipality,
}: Pick<
	ReturnType<typeof useCoverageRequestData>,
	"setUpdatingIds" | "updateStatus" | "seedMunicipality"
>) {
	const markUpdating = (id: string, isUpdating: boolean) => {
		setUpdatingIds((current) => {
			const next = new Set(current);
			if (isUpdating) {
				next.add(id);
			} else {
				next.delete(id);
			}
			return next;
		});
	};
	const handleStatusChange = async (
		request: CoverageRequest,
		status: CoverageRequestStatus,
	) => {
		const statusReason = window.prompt(
			status === "active"
				? "Activation note (optional)"
				: `Reason for ${status} status (optional)`,
			request.statusReason ?? "",
		);
		if (statusReason === null) return;
		markUpdating(request._id, true);
		try {
			await updateStatus({
				requestId: request._id,
				status,
				statusReason: statusReason.trim() || undefined,
			});
			toast.success(`Request marked ${status}`);
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Failed to update request";
			toast.error(message);
		} finally {
			markUpdating(request._id, false);
		}
	};
	const handlePriorityChange = async (
		request: CoverageRequest,
		priority: CoverageRequestPriority,
	) => {
		markUpdating(request._id, true);
		try {
			await updateStatus({
				requestId: request._id,
				status: request.status,
				priority,
			});
			toast.success(`Priority set to ${priority}`);
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Failed to update priority";
			toast.error(message);
		} finally {
			markUpdating(request._id, false);
		}
	};
	const handleSeed = async (request: CoverageRequest) => {
		markUpdating(request._id, true);
		try {
			await seedMunicipality({
				requestId: request._id as Id<"coverageRequests">,
				platform: "generic",
			});
			toast.success(`${request.municipalityName} seeded`);
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Failed to seed municipality";
			toast.error(message);
		} finally {
			markUpdating(request._id, false);
		}
	};
	return { handleStatusChange, handlePriorityChange, handleSeed };
}

export type CoverageRequestsView = ReturnType<typeof useCoverageRequestData> &
	ReturnType<typeof useCoverageRequestActions>;
