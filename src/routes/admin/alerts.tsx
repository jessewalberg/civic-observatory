import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { AlertStatGrid } from "@/components/admin/alerts/AlertStatGrid";
import { AlertsAccessDenied } from "@/components/admin/alerts/AlertsAccessDenied";
import { AlertsHeader } from "@/components/admin/alerts/AlertsHeader";
import { AlertsLoadingState } from "@/components/admin/alerts/AlertsLoadingState";
import { AlertTableCard } from "@/components/admin/alerts/AlertTableCard";
import { useAlertDeliveryHealth } from "@/components/admin/alerts/useAlertDeliveryHealth";
import { requireAuth } from "@/lib/serverAuth";

export const Route = createFileRoute("/admin/alerts")({
	beforeLoad: async () => {
		await requireAuth();
	},
	head: () => ({
		meta: [
			{ title: "Alert Delivery Health | Civic Observatory Admin" },
			{
				name: "description",
				content: "Admin alert delivery queue and failure state",
			},
			{ name: "robots", content: "noindex, nofollow" },
		],
	}),
	component: AlertDeliveryHealthPage,
});
function AlertDeliveryHealthPage() {
	return <AlertDeliveryHealthContent />;
}
function AlertDeliveryHealthContent() {
	const view = useAlertDeliveryHealth();
	const { isAdmin, health, isLoading } = view;
	if (isLoading) {
		return <AlertsLoadingState />;
	}
	if (!isAdmin || !health) {
		return <AlertsAccessDenied />;
	}
	const filteredCount = health.alerts.length;
	const scanWindowDays = Math.round(health.scanWindowMs / 86400000);
	return (
		<div className="min-h-screen bg-background">
			<div className="container mx-auto px-4 py-8">
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.4 }}
				>
					<AlertsHeader health={health} scanWindowDays={scanWindowDays} />

					<AlertStatGrid health={health} />

					<AlertTableCard
						view={view}
						health={health}
						filteredCount={filteredCount}
					/>
				</motion.div>
			</div>
		</div>
	);
}
