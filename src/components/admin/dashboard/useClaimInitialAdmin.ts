import { toast } from "sonner";
import type { useAdminDashboardData } from "./useAdminDashboardData";

export function useClaimInitialAdmin({
	setIsClaimingAdmin,
	claimInitialAdmin,
}: Pick<
	ReturnType<typeof useAdminDashboardData>,
	"setIsClaimingAdmin" | "claimInitialAdmin"
>) {
	const handleClaimInitialAdmin = async () => {
		setIsClaimingAdmin(true);
		try {
			await claimInitialAdmin({});
			toast.success("Admin access granted");
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Failed to claim admin";
			toast.error(message);
		} finally {
			setIsClaimingAdmin(false);
		}
	};
	return { handleClaimInitialAdmin };
}
