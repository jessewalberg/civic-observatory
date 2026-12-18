import { useEffect, useId, useState } from "react";
import { useRead } from "@/lib/data";
import { buildSubscriptionPreview } from "@/lib/subscriptionPreview";
import { api } from "../../../server/api";
import type { SubscriptionModalProps } from "./subscriptionModalTypes";
import { EMPTY_FILTERS } from "./subscriptionModalTypes";

export function useSubscriptionForm({
	municipalityName,
	existingSubscription,
	defaultTopicFilters = EMPTY_FILTERS,
	defaultMeetingTypes = EMPTY_FILTERS,
	userTier,
}: SubscriptionModalProps) {
	const baseId = useId();
	// Form state
	const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
	const [selectedMeetingTypes, setSelectedMeetingTypes] = useState<string[]>(
		[],
	);
	const [alertFrequency, setAlertFrequency] = useState<
		"immediate" | "daily" | "weekly"
	>("daily");
	const [emailEnabled, setEmailEnabled] = useState(true);
	const [agendaAlertsEnabled, setAgendaAlertsEnabled] = useState(false);
	const [keywordsInclude, setKeywordsInclude] = useState("");
	const [keywordsExclude, setKeywordsExclude] = useState("");
	const defaultTopicFilterKey = defaultTopicFilters.join("|");
	const defaultMeetingTypeKey = defaultMeetingTypes.join("|");
	const queriedUser = useRead(
		api.functions.users.queries.current,
		userTier ? "skip" : {},
	);
	const resolvedUserTier = userTier ?? queriedUser?.tier;
	const canUseImmediate = resolvedUserTier === "pro";
	// Initialize form with existing subscription data
	useEffect(() => {
		if (existingSubscription) {
			setSelectedTopics(existingSubscription.topicFilters ?? []);
			setSelectedMeetingTypes(existingSubscription.meetingTypes ?? []);
			setAlertFrequency(existingSubscription.alertFrequency);
			setEmailEnabled(existingSubscription.emailEnabled);
			setAgendaAlertsEnabled(existingSubscription.agendaAlertsEnabled === true);
			setKeywordsInclude(
				existingSubscription.keywordsInclude?.join(", ") ?? "",
			);
			setKeywordsExclude(
				existingSubscription.keywordsExclude?.join(", ") ?? "",
			);
		} else {
			// Reset to defaults for new subscription
			setSelectedTopics(defaultTopicFilterKey ? defaultTopicFilters : []);
			setSelectedMeetingTypes(defaultMeetingTypeKey ? defaultMeetingTypes : []);
			setAlertFrequency("daily");
			setEmailEnabled(true);
			setAgendaAlertsEnabled(false);
			setKeywordsInclude("");
			setKeywordsExclude("");
		}
	}, [
		existingSubscription,
		defaultTopicFilterKey,
		defaultTopicFilters,
		defaultMeetingTypeKey,
		defaultMeetingTypes,
	]);
	const preview = buildSubscriptionPreview({
		municipalityName,
		selectedTopics,
		selectedMeetingTypes,
		alertFrequency,
		emailEnabled,
		agendaAlertsEnabled,
		userTier: resolvedUserTier,
	});
	const handleTopicToggle = (topic: string) => {
		setSelectedTopics((prev) =>
			prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic],
		);
	};
	const handleMeetingTypeToggle = (type: string) => {
		setSelectedMeetingTypes((prev) =>
			prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type],
		);
	};
	return {
		baseId,
		selectedTopics,
		setSelectedTopics,
		selectedMeetingTypes,
		setSelectedMeetingTypes,
		alertFrequency,
		setAlertFrequency,
		emailEnabled,
		setEmailEnabled,
		agendaAlertsEnabled,
		setAgendaAlertsEnabled,
		keywordsInclude,
		setKeywordsInclude,
		keywordsExclude,
		setKeywordsExclude,
		canUseImmediate,
		preview,
		handleTopicToggle,
		handleMeetingTypeToggle,
	};
}
