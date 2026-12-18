import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { EditSubscriptionModal } from "@/components/subscriptions/EditSubscriptionModal";
import { ProUpgradeBanner } from "@/components/subscriptions/ProUpgradeBanner";
import { SubscriptionListCard } from "@/components/subscriptions/SubscriptionListCard";
import { SubscriptionStats } from "@/components/subscriptions/SubscriptionStats";
import { SubscriptionsHeader } from "@/components/subscriptions/SubscriptionsHeader";
import { SubscriptionsLoadingState } from "@/components/subscriptions/SubscriptionsLoadingState";
import { useSubscriptionActions } from "@/components/subscriptions/useSubscriptionActions";
import { useSubscriptionsData } from "@/components/subscriptions/useSubscriptionsData";
import { NOINDEX_ROBOTS } from "@/lib/seo";
import { requireAuth } from "@/lib/serverAuth";

// cn utility not currently used
export const Route = createFileRoute("/dashboard/subscriptions")({
	beforeLoad: async () => {
		await requireAuth();
	},
	head: () => ({
		meta: [
			{ title: "Subscriptions | Civic Observatory" },
			{
				name: "description",
				content: "Manage your municipality subscriptions",
			},
			{ name: "robots", content: NOINDEX_ROBOTS },
		],
	}),
	component: SubscriptionsPage,
});
function SubscriptionsPage() {
	return <SubscriptionsContent />;
}
function SubscriptionsContent() {
	const v0 = useSubscriptionsData();
	const v1 = useSubscriptionActions(v0);
	const view = { ...v0, ...v1 };
	const { editingSubscription, user, subscriptions, subscriptionCount } = view;
	// Loading state
	if (!user || subscriptions === undefined) {
		return <SubscriptionsLoadingState />;
	}
	return (
		<div className="min-h-screen bg-background">
			<div className="container mx-auto px-4 py-8 max-w-4xl">
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.4 }}
				>
					{/* Header */}
					<SubscriptionsHeader />

					{/* Stats */}
					<SubscriptionStats view={view} user={user} />

					{/* Subscriptions List */}
					<SubscriptionListCard view={view} subscriptions={subscriptions} />

					{/* Pro Upgrade Banner */}
					{user.tier !== "pro" && (subscriptionCount?.total ?? 0) >= 3 && (
						<ProUpgradeBanner />
					)}
				</motion.div>
			</div>

			{/* Edit Modal */}
			{editingSubscription && (
				<EditSubscriptionModal
					view={view}
					editingSubscription={editingSubscription}
					user={user}
				/>
			)}
		</div>
	);
}
