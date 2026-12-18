import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { BillingCard } from "@/components/dashboard/BillingCard";
import { DashboardFeedCard } from "@/components/dashboard/DashboardFeedCard";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { DashboardStats } from "@/components/dashboard/DashboardStats";
import { useDashboardData } from "@/components/dashboard/useDashboardData";
import { useMarkAllRead } from "@/components/dashboard/useMarkAllRead";
import { DashboardSkeleton } from "@/components/skeletons";
import { NOINDEX_ROBOTS } from "@/lib/seo";
import { requireAuth } from "@/lib/serverAuth";

export const Route = createFileRoute("/dashboard/")({
	beforeLoad: async () => {
		await requireAuth();
	},
	head: () => ({
		meta: [
			{ title: "Dashboard | Civic Observatory" },
			{
				name: "description",
				content: "Your personalized feed of local government updates",
			},
			{ name: "robots", content: NOINDEX_ROBOTS },
		],
	}),
	component: DashboardPage,
	pendingComponent: DashboardSkeleton,
});
function DashboardPage() {
	return <DashboardContent />;
}
function DashboardContent() {
	const v0 = useDashboardData();
	const v1 = useMarkAllRead(v0);
	const view = { ...v0, ...v1 };
	const { user, feed } = view;
	// Loading state
	if (!user || feed === undefined) {
		return <DashboardSkeleton />;
	}
	return (
		<div className="min-h-screen bg-background">
			<div className="container mx-auto px-4 py-8 max-w-4xl pt-24">
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.4 }}
				>
					{/* Header */}
					<DashboardHeader view={view} />

					{/* Stats and Usage */}
					<DashboardStats view={view} />

					{/* Billing Card */}
					<BillingCard tier={user.tier} />

					{/* Feed */}
					<DashboardFeedCard view={view} feed={feed} />
				</motion.div>
			</div>
		</div>
	);
}
