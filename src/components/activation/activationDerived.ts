import {
	getActivationFunnelSteps,
	getSubscriptionLimitState,
} from "@/lib/activationFlow";
import { buildSubscriptionPreview } from "@/lib/subscriptionPreview";
import type { ActivationView } from "./useActivationHandlers";

export type DeriveInput = Pick<
	ActivationView,
	| "selectedMunicipality"
	| "existingSubscription"
	| "selectedTopics"
	| "selectedMeetingTypes"
> & {
	user: NonNullable<ActivationView["user"]>;
	subscriptionCount: NonNullable<ActivationView["subscriptionCount"]>;
	alertCounts: NonNullable<ActivationView["alertCounts"]>;
};

export function deriveActivation({
	user,
	subscriptionCount,
	alertCounts,
	selectedMunicipality,
	existingSubscription,
	selectedTopics,
	selectedMeetingTypes,
}: DeriveInput) {
	const limitState = getSubscriptionLimitState({
		tier: user.tier,
		totalSubscriptions: subscriptionCount.total,
	});
	const funnelSteps = getActivationFunnelSteps({
		isSignedIn: true,
		hasSelectedMunicipality: Boolean(selectedMunicipality),
		activeSubscriptions: subscriptionCount.active,
		sentAlerts: alertCounts.sent,
	});
	const activationPreview = selectedMunicipality
		? buildSubscriptionPreview({
				municipalityName: selectedMunicipality.name,
				selectedTopics,
				selectedMeetingTypes,
				alertFrequency: "daily",
				emailEnabled: true,
				userTier: user.tier,
			})
		: null;
	const isCheckingSelectedSubscription =
		Boolean(selectedMunicipality) && existingSubscription === undefined;
	const canOpenSubscriptionModal =
		Boolean(selectedMunicipality) &&
		(Boolean(existingSubscription) || limitState.canCreateSubscription);
	return {
		limitState,
		funnelSteps,
		activationPreview,
		isCheckingSelectedSubscription,
		canOpenSubscriptionModal,
	};
}

export type ActivationDerived = ReturnType<typeof deriveActivation>;
