import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2, Shield } from "lucide-react";
import { motion } from "motion/react";
import { CoverageAlertsCard } from "@/components/admin/coverageHealth/CoverageAlertsCard";
import { CoverageFiltersCard } from "@/components/admin/coverageHealth/CoverageFiltersCard";
import { CoverageHeader } from "@/components/admin/coverageHealth/CoverageHeader";
import { CoverageStatGrid } from "@/components/admin/coverageHealth/CoverageStatGrid";
import { CoverageTableCard } from "@/components/admin/coverageHealth/CoverageTableCard";
import { OnboardingChecklistCard } from "@/components/admin/coverageHealth/OnboardingChecklistCard";
import { PlatformHealthCard } from "@/components/admin/coverageHealth/PlatformHealthCard";
import { useCoverageDashboard } from "@/components/admin/coverageHealth/useCoverageDashboard";
import { Button } from "@/components/ui/button";
import { requireAuth } from "@/lib/serverAuth";

export const Route = createFileRoute("/admin/coverage")({
	beforeLoad: async () => {
		await requireAuth();
	},
	head: () => ({
		meta: [
			{ title: "Coverage Health | Civic Observatory Admin" },
			{
				name: "description",
				content: "Internal municipality coverage health dashboard",
			},
			{ name: "robots", content: "noindex, nofollow" },
		],
	}),
	component: CoverageAdminPage,
});
function CoverageAdminPage() {
	return <CoverageContent />;
}
function CoverageContent() {
	const view = useCoverageDashboard();
	const { coverageRows, onboardingChecklists } = view;
	if (coverageRows === undefined || onboardingChecklists === undefined) {
		return (
			<div className="min-h-screen bg-background flex items-center justify-center">
				<div className="flex items-center gap-3 text-muted-foreground">
					<Loader2 className="h-6 w-6 animate-spin text-primary" />
					<span>Loading coverage health...</span>
				</div>
			</div>
		);
	}
	if (coverageRows === null || onboardingChecklists === null) {
		return (
			<div className="min-h-screen bg-background flex items-center justify-center">
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					className="text-center max-w-md mx-auto px-4"
				>
					<div className="rounded-full bg-red-500/10 p-4 mb-4 mx-auto w-fit">
						<Shield className="h-8 w-8 text-red-400" />
					</div>
					<h1 className="font-display text-2xl font-bold text-foreground mb-2">
						Access Denied
					</h1>
					<p className="text-muted-foreground mb-6">
						Coverage health is restricted to administrators.
					</p>
					<Link to="/">
						<Button variant="outline">Return Home</Button>
					</Link>
				</motion.div>
			</div>
		);
	}
	return (
		<div className="min-h-screen bg-background">
			<div className="container mx-auto px-4 py-8">
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.4 }}
				>
					<CoverageHeader />

					<CoverageStatGrid view={view} />

					<PlatformHealthCard view={view} />

					<CoverageAlertsCard view={view} />

					<OnboardingChecklistCard view={view} />

					<CoverageFiltersCard view={view} />

					<CoverageTableCard view={view} />
				</motion.div>
			</div>
		</div>
	);
}
