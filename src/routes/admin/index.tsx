import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { AdminAccessDenied } from "@/components/admin/dashboard/AdminAccessDenied";
import { AdminHeader } from "@/components/admin/dashboard/AdminHeader";
import { AdminLoadingState } from "@/components/admin/dashboard/AdminLoadingState";
import { AdminQuickLinks } from "@/components/admin/dashboard/AdminQuickLinks";
import { AdminStatGrid } from "@/components/admin/dashboard/AdminStatGrid";
import { MunicipalityStatsCard } from "@/components/admin/dashboard/MunicipalityStatsCard";
import { PlatformHealthCard } from "@/components/admin/dashboard/PlatformHealthCard";
import { ScraperStatsCard } from "@/components/admin/dashboard/ScraperStatsCard";
import { UserActivityCard } from "@/components/admin/dashboard/UserActivityCard";
import { useAdminDashboardData } from "@/components/admin/dashboard/useAdminDashboardData";
import { useClaimInitialAdmin } from "@/components/admin/dashboard/useClaimInitialAdmin";
import { useMunicipalityTotals } from "@/components/admin/dashboard/useMunicipalityTotals";
import { requireAuth } from "@/lib/serverAuth";

export const Route = createFileRoute("/admin/")({
	beforeLoad: async () => {
		await requireAuth();
	},
	head: () => ({
		meta: [
			{ title: "Admin Dashboard | Civic Observatory" },
			{ name: "description", content: "Admin overview and statistics" },
			{ name: "robots", content: "noindex, nofollow" },
		],
	}),
	component: AdminIndexPage,
});
function AdminIndexPage() {
	return <AdminContent />;
}
function AdminContent() {
	const v0 = useAdminDashboardData();
	const v1 = useClaimInitialAdmin(v0);
	const v2 = useMunicipalityTotals(v0);
	const view = { ...v0, ...v1, ...v2 };
	const { isAdmin, isLoading } = view;
	if (isLoading) {
		return <AdminLoadingState />;
	}
	if (!isAdmin) {
		return <AdminAccessDenied view={view} />;
	}
	return (
		<div className="min-h-screen bg-background">
			<div className="container mx-auto px-4 py-8">
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.4 }}
				>
					{/* Header */}
					<AdminHeader />

					{/* Quick Links */}
					<AdminQuickLinks />

					{/* Stats Grid */}
					<AdminStatGrid view={view} />

					{/* Activity Stats */}
					<div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
						{/* User Activity */}
						<UserActivityCard view={view} />

						{/* Municipality Stats */}
						<MunicipalityStatsCard view={view} />

						{/* Scraper Stats */}
						<ScraperStatsCard view={view} />
					</div>

					{/* Platform Health */}
					<PlatformHealthCard view={view} />
				</motion.div>
			</div>
		</div>
	);
}
