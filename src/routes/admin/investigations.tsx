import { createFileRoute } from "@tanstack/react-router";
import { Loader2, RefreshCw } from "lucide-react";
import { motion } from "motion/react";
import { AuditDiagnosisCard } from "@/components/admin/investigations/AuditDiagnosisCard";
import { AuditMeetingTables } from "@/components/admin/investigations/AuditMeetingTables";
import { AuditMetricGrid } from "@/components/admin/investigations/AuditMetricGrid";
import { InvestigationsAccessDenied } from "@/components/admin/investigations/InvestigationsAccessDenied";
import { InvestigationsHeader } from "@/components/admin/investigations/InvestigationsHeader";
import { InvestigationsLoadingState } from "@/components/admin/investigations/InvestigationsLoadingState";
import { UnstickProcessingCard } from "@/components/admin/investigations/UnstickProcessingCard";
import { useInvestigationData } from "@/components/admin/investigations/useInvestigationData";
import { useInvestigationRequeueActions } from "@/components/admin/investigations/useInvestigationRequeueActions";
import {
	type InvestigationsView,
	useInvestigationUnstickAction,
} from "@/components/admin/investigations/useInvestigationUnstickAction";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { requireAuth } from "@/lib/serverAuth";

export const Route = createFileRoute("/admin/investigations")({
	beforeLoad: async () => {
		await requireAuth();
	},
	head: () => ({
		meta: [
			{ title: "Meeting Investigations | Civic Observatory Admin" },
			{
				name: "description",
				content:
					"Investigate missing summaries and requeue municipality meetings",
			},
			{ name: "robots", content: "noindex, nofollow" },
		],
	}),
	component: InvestigationsPage,
});
function InvestigationsPage() {
	return <InvestigationContent />;
}
function InvestigationContent() {
	const v0 = useInvestigationData();
	const v1 = useInvestigationRequeueActions(v0);
	const v2 = useInvestigationUnstickAction(v0);
	const view = { ...v0, ...v1, ...v2 };
	const { selectedMunicipalityId, isAdmin, municipalities, audit } = view;
	const isLoading =
		isAdmin === undefined ||
		municipalities === undefined ||
		(selectedMunicipalityId ? audit === undefined : false);
	if (isLoading) {
		return <InvestigationsLoadingState />;
	}
	if (!isAdmin) {
		return <InvestigationsAccessDenied />;
	}
	return (
		<div className="min-h-screen bg-background">
			<div className="container mx-auto px-4 py-8">
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.4 }}
				>
					<InvestigationsHeader />

					<InvestigationControlsCard view={view} />
					<UnstickProcessingCard view={view} />

					{audit ? (
						<>
							<AuditMetricGrid view={view} />

							<AuditDiagnosisCard view={view} />

							<AuditMeetingTables view={view} />
						</>
					) : (
						<Card className="p-8 text-center text-muted-foreground">
							No investigation data available for this municipality.
						</Card>
					)}
				</motion.div>
			</div>
		</div>
	);
}

function InvestigationControlsCard({ view }: { view: InvestigationsView }) {
	const {
		selectedMunicipalityId,
		setSelectedMunicipalityId,
		municipalityOptions,
		handleBulkRequeue,
		audit,
		isBulkRequeueing,
		handleUnstickProcessing,
	} = view;
	return (
		<Card className="p-4 mb-6">
			<div className="flex flex-col md:flex-row gap-4 md:items-center md:justify-between">
				<div className="w-full md:max-w-[460px]">
					<p className="text-xs text-muted-foreground mb-1">
						Select municipality
					</p>
					<Select
						value={selectedMunicipalityId || undefined}
						onValueChange={setSelectedMunicipalityId}
					>
						<SelectTrigger>
							<SelectValue placeholder="Select municipality..." />
						</SelectTrigger>
						<SelectContent>
							{municipalityOptions.map((municipality) => (
								<SelectItem key={municipality._id} value={municipality._id}>
									{municipality.name}, {municipality.state}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>

				<div className="flex items-center gap-2">
					<Button
						variant="outline"
						onClick={handleBulkRequeue}
						disabled={
							!audit ||
							isBulkRequeueing ||
							(audit?.totals.requeueCandidates ?? 0) === 0
						}
					>
						{isBulkRequeueing ? (
							<Loader2 className="h-4 w-4 mr-2 animate-spin" />
						) : (
							<RefreshCw className="h-4 w-4 mr-2" />
						)}
						Requeue Candidates ({audit?.totals.requeueCandidates ?? 0})
					</Button>
					<Button
						variant="outline"
						onClick={handleUnstickProcessing}
						disabled={!audit || audit.statuses.processing === 0}
					>
						Unstick Processing ({audit?.statuses.processing ?? 0})
					</Button>
				</div>
			</div>
		</Card>
	);
}
