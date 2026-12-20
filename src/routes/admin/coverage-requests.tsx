import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { RequestQueueCard } from "@/components/admin/coverageRequests/RequestQueueCard";
import { RequestStatGrid } from "@/components/admin/coverageRequests/RequestStatGrid";
import { RequestsAccessDenied } from "@/components/admin/coverageRequests/RequestsAccessDenied";
import { RequestsHeader } from "@/components/admin/coverageRequests/RequestsHeader";
import { RequestsLoadingState } from "@/components/admin/coverageRequests/RequestsLoadingState";
import { getRequestStats } from "@/components/admin/coverageRequests/requestFormat";
import { useCoverageRequestActions } from "@/components/admin/coverageRequests/useCoverageRequestActions";
import { useCoverageRequestData } from "@/components/admin/coverageRequests/useCoverageRequestData";
import { requireAuth } from "@/lib/serverAuth";

export const Route = createFileRoute("/admin/coverage-requests")({
	beforeLoad: async () => {
		await requireAuth();
	},
	head: () => ({
		meta: [
			{ title: "Coverage Requests | Civic Observatory Admin" },
			{
				name: "description",
				content: "Operator queue for requested municipality coverage",
			},
			{ name: "robots", content: "noindex, nofollow" },
		],
	}),
	component: CoverageRequestsAdminPage,
});
function CoverageRequestsAdminPage() {
	const v0 = useCoverageRequestData();
	const v1 = useCoverageRequestActions(v0);
	const view = { ...v0, ...v1 };
	const { requests } = view;
	if (requests === undefined) {
		return <RequestsLoadingState />;
	}
	if (requests === null) {
		return <RequestsAccessDenied />;
	}
	const stats = getRequestStats(requests);
	return (
		<div className="min-h-screen bg-background">
			<div className="container mx-auto px-4 py-8">
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.4 }}
					className="space-y-6"
				>
					<RequestsHeader />

					<RequestStatGrid stats={stats} />

					<RequestQueueCard view={view} requests={requests} />
				</motion.div>
			</div>
		</div>
	);
}
