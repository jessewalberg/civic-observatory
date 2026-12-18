import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { BatchControlsCard } from "@/components/admin/scrapers/BatchControlsCard";
import { FailedJobsCard } from "@/components/admin/scrapers/FailedJobsCard";
import { MunicipalityTableColumn } from "@/components/admin/scrapers/MunicipalityTableColumn";
import { RecentJobsCard } from "@/components/admin/scrapers/RecentJobsCard";
import { RunningJobsCard } from "@/components/admin/scrapers/RunningJobsCard";
import { ScrapersAccessDenied } from "@/components/admin/scrapers/ScrapersAccessDenied";
import { ScrapersHeader } from "@/components/admin/scrapers/ScrapersHeader";
import { ScrapersLoadingState } from "@/components/admin/scrapers/ScrapersLoadingState";
import { ScrapersStatGrid } from "@/components/admin/scrapers/ScrapersStatGrid";
import { useScraperAdminData } from "@/components/admin/scrapers/useScraperAdminData";
import { useScraperDerivedStats } from "@/components/admin/scrapers/useScraperDerivedStats";
import { useScraperScrapeActions } from "@/components/admin/scrapers/useScraperScrapeActions";
import { useScraperValidationActions } from "@/components/admin/scrapers/useScraperValidationActions";
import { ValidationCard } from "@/components/admin/scrapers/ValidationCard";
import { requireAuth } from "@/lib/serverAuth";

export const Route = createFileRoute("/admin/scrapers")({
	beforeLoad: async () => {
		await requireAuth();
	},
	head: () => ({
		meta: [
			{ title: "Scraper Admin | Civic Observatory" },
			{ name: "description", content: "Manage web scrapers" },
			{ name: "robots", content: "noindex, nofollow" },
		],
	}),
	component: ScrapersAdminPage,
});
function ScrapersAdminPage() {
	return <ScrapersContent />;
}
function ScrapersContent() {
	const v0 = useScraperAdminData();
	const v1 = useScraperScrapeActions(v0);
	const v2 = useScraperValidationActions(v0);
	const v3 = useScraperDerivedStats(v0);
	const view = { ...v0, ...v1, ...v2, ...v3 };
	const { isAdmin, stats, runningJobs, failedJobs, municipalities } = view;
	const isLoading =
		isAdmin === undefined ||
		stats === undefined ||
		municipalities === undefined;
	if (isLoading) {
		return <ScrapersLoadingState />;
	}
	if (!isAdmin) {
		return <ScrapersAccessDenied />;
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
					<ScrapersHeader />

					{/* Stats Overview */}
					<ScrapersStatGrid view={view} />

					{/* Batch Controls */}
					<BatchControlsCard view={view} />

					<ValidationCard view={view} />

					<div className="grid lg:grid-cols-3 gap-8">
						{/* Municipality Table */}
						<MunicipalityTableColumn view={view} />

						{/* Job Queue / Recent Activity */}
						<div className="space-y-6">
							{/* Running Jobs */}
							{runningJobs && runningJobs.length > 0 && (
								<RunningJobsCard view={view} />
							)}

							{/* Failed Jobs */}
							{failedJobs && failedJobs.length > 0 && (
								<FailedJobsCard view={view} />
							)}

							{/* Recent Jobs */}
							<RecentJobsCard view={view} />
						</div>
					</div>
				</motion.div>
			</div>
		</div>
	);
}
