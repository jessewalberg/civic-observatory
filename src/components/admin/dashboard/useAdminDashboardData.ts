import { useState } from "react";
import { useCommand, useRead } from "@/lib/data";
import { api } from "../../../../server/api";

export function useAdminDashboardData() {
	const [isClaimingAdmin, setIsClaimingAdmin] = useState(false);
	const isAdmin = useRead(api.functions.users.queries.isAdmin, {});
	const bootstrapStatus = useRead(
		api.functions.users.queries.getAdminBootstrapStatus,
		{},
	);
	const userStats = useRead(api.functions.users.queries.getAdminStats, {});
	const scrapeStats = useRead(api.functions.scrapeJobs.queries.getStats, {});
	const municipalities = useRead(api.functions.municipalities.queries.list, {});
	const claimInitialAdmin = useCommand(
		api.functions.users.mutations.claimInitialAdmin,
	);
	const isLoading =
		isAdmin === undefined ||
		bootstrapStatus === undefined ||
		userStats === undefined ||
		municipalities === undefined;
	return {
		isClaimingAdmin,
		setIsClaimingAdmin,
		isAdmin,
		bootstrapStatus,
		userStats,
		scrapeStats,
		municipalities,
		claimInitialAdmin,
		isLoading,
	};
}
