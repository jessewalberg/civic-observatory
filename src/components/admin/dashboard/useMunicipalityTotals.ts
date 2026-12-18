import type { useAdminDashboardData } from "./useAdminDashboardData";
import type { useClaimInitialAdmin } from "./useClaimInitialAdmin";

export function useMunicipalityTotals({
	municipalities,
}: Pick<ReturnType<typeof useAdminDashboardData>, "municipalities">) {
	const totalMunicipalities = municipalities?.length ?? 0;
	const activeMunicipalities =
		municipalities?.filter((m) => m.isActive).length ?? 0;
	const verifiedMunicipalities =
		municipalities?.filter((m) => m.isVerified).length ?? 0;
	return { totalMunicipalities, activeMunicipalities, verifiedMunicipalities };
}

export type AdminDashboardView = ReturnType<typeof useAdminDashboardData> &
	ReturnType<typeof useClaimInitialAdmin> &
	ReturnType<typeof useMunicipalityTotals>;
