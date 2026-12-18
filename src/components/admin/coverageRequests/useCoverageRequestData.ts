import { useState } from "react";
import { useCommand, useRead } from "@/lib/data";
import { api } from "../../../../server/api";
import type {
	CoverageRequest,
	CoverageRequestPriority,
	CoverageRequestStatus,
} from "./requestTypes";

export function useCoverageRequestData() {
	const [statusFilter, setStatusFilter] = useState<
		CoverageRequestStatus | "all"
	>("all");
	const [priorityFilter, setPriorityFilter] = useState<
		CoverageRequestPriority | "all"
	>("all");
	const [updatingIds, setUpdatingIds] = useState<Set<string>>(() => new Set());
	const requests = useRead(
		api.functions.coverageRequests.queries.listForAdmin,
		{
			status: statusFilter === "all" ? undefined : statusFilter,
			priority: priorityFilter === "all" ? undefined : priorityFilter,
			limit: 100,
		},
	) as CoverageRequest[] | null | undefined;
	const updateStatus = useCommand(
		api.functions.coverageRequests.mutations.updateStatus,
	);
	const seedMunicipality = useCommand(
		api.functions.coverageRequests.mutations.seedMunicipality,
	);
	return {
		statusFilter,
		setStatusFilter,
		priorityFilter,
		setPriorityFilter,
		updatingIds,
		setUpdatingIds,
		requests,
		updateStatus,
		seedMunicipality,
	};
}
