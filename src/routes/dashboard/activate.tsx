import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { ActivationCoverageCard } from "@/components/activation/ActivationCoverageCard";
import { ActivationHeader } from "@/components/activation/ActivationHeader";
import { ActivationMunicipalityList } from "@/components/activation/ActivationMunicipalityList";
import { ActivationPreviewCard } from "@/components/activation/ActivationPreviewCard";
import { ActivationProgress } from "@/components/activation/ActivationProgress";
import { ActivationSearchCard } from "@/components/activation/ActivationSearchCard";
import { ActivationSkeleton } from "@/components/activation/ActivationSkeleton";
import { ActivationSubscriptionModal } from "@/components/activation/ActivationSubscriptionModal";
import { ActivationTopicsCard } from "@/components/activation/ActivationTopicsCard";
import { deriveActivation } from "@/components/activation/activationDerived";
import { useActivationHandlers } from "@/components/activation/useActivationHandlers";
import { useActivationQueries } from "@/components/activation/useActivationQueries";
import { useActivationState } from "@/components/activation/useActivationState";
import { useSelectedMunicipality } from "@/components/activation/useSelectedMunicipality";
import { CoverageRequestDialog } from "@/components/CoverageRequestDialog";
import { NOINDEX_ROBOTS } from "@/lib/seo";
import { requireAuth } from "@/lib/serverAuth";

export const Route = createFileRoute("/dashboard/activate")({
	beforeLoad: async () => {
		await requireAuth();
	},
	head: () => ({
		meta: [
			{ title: "Set Up Alerts | Civic Observatory" },
			{
				name: "description",
				content: "Choose municipality and topic alert subscriptions",
			},
			{ name: "robots", content: NOINDEX_ROBOTS },
		],
	}),
	component: ActivationPage,
});
function ActivationPage() {
	const v0 = useActivationState();
	const v1 = useActivationQueries(v0);
	const v2 = useSelectedMunicipality({ ...v0, ...v1 });
	const v3 = useActivationHandlers(v0);
	const view = { ...v0, ...v1, ...v2, ...v3 };
	const {
		searchQuery,
		selectedState,
		selectedTopics,
		selectedMeetingTypes,
		isSubscriptionModalOpen,
		isCoverageRequestOpen,
		setIsCoverageRequestOpen,
		user,
		stateGroups,
		subscriptionCount,
		alertCounts,
		existingSubscription,
		municipalities,
		selectedMunicipality,
	} = view;
	if (
		!user ||
		municipalities === undefined ||
		stateGroups === undefined ||
		!subscriptionCount ||
		!alertCounts
	) {
		return <ActivationSkeleton />;
	}
	const derived = deriveActivation({
		user,
		subscriptionCount,
		alertCounts,
		selectedMunicipality,
		existingSubscription,
		selectedTopics,
		selectedMeetingTypes,
	});
	const { funnelSteps } = derived;
	return (
		<div className="min-h-screen bg-background">
			<div className="container mx-auto max-w-6xl px-4 py-8 pt-24">
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.35 }}
					className="space-y-6"
				>
					<ActivationHeader />

					<ActivationProgress steps={funnelSteps} />

					<div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
						<div className="space-y-6">
							<ActivationSearchCard view={view} />

							<ActivationMunicipalityList
								view={view}
								municipalities={municipalities}
							/>

							<ActivationTopicsCard view={view} />
						</div>

						<div className="space-y-4">
							<ActivationPreviewCard view={view} derived={derived} />

							<ActivationCoverageCard subscriptionCount={subscriptionCount} />
						</div>
					</div>
				</motion.div>
			</div>

			{isSubscriptionModalOpen && selectedMunicipality && (
				<ActivationSubscriptionModal
					view={view}
					user={user}
					selectedMunicipality={selectedMunicipality}
				/>
			)}
			<CoverageRequestDialog
				open={isCoverageRequestOpen}
				onOpenChange={setIsCoverageRequestOpen}
				defaultMunicipalityName={searchQuery}
				defaultState={selectedState}
				defaultTopicInterests={selectedTopics}
				auth={{
					userEmail: user.email,
					isAuthenticated: true,
					isLoading: false,
				}}
			/>
		</div>
	);
}
