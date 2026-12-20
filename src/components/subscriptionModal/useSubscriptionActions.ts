import { useState } from "react";
import { toast } from "sonner";
import { useCommand } from "@/lib/data";
import { api } from "../../../server/api";
import type { SubscriptionModalProps } from "./subscriptionModalTypes";
import type { useSubscriptionForm } from "./useSubscriptionForm";

export function useSubscriptionActions(
	{
		onOpenChange,
		municipalityId,
		municipalityName,
		existingSubscription,
	}: SubscriptionModalProps,
	form: SubscriptionFormState,
) {
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isDeleting, setIsDeleting] = useState(false);
	const {
		selectedTopics,
		selectedMeetingTypes,
		alertFrequency,
		emailEnabled,
		agendaAlertsEnabled,
		keywordsInclude,
		keywordsExclude,
	} = form;
	const createSubscription = useCommand(
		api.functions.subscriptions.mutations.create,
	);
	const updateSubscription = useCommand(
		api.functions.subscriptions.mutations.update,
	);
	const removeSubscription = useCommand(
		api.functions.subscriptions.mutations.remove,
	);
	// Parse comma-separated keywords into array
	const parseKeywords = (input: string): string[] => {
		return input
			.split(",")
			.map((k) => k.trim())
			.filter((k) => k.length > 0);
	};
	const handleSave = async () => {
		setIsSubmitting(true);
		try {
			const parsedInclude = parseKeywords(keywordsInclude);
			const parsedExclude = parseKeywords(keywordsExclude);
			if (existingSubscription) {
				await updateSubscription({
					subscriptionId: existingSubscription._id,
					topicFilters: selectedTopics.length > 0 ? selectedTopics : undefined,
					meetingTypes:
						selectedMeetingTypes.length > 0 ? selectedMeetingTypes : undefined,
					keywordsInclude: parsedInclude.length > 0 ? parsedInclude : undefined,
					keywordsExclude: parsedExclude.length > 0 ? parsedExclude : undefined,
					alertFrequency,
					emailEnabled,
					agendaAlertsEnabled,
				});
				toast.success("Subscription updated");
			} else {
				await createSubscription({
					municipalityId,
					topicFilters: selectedTopics.length > 0 ? selectedTopics : undefined,
					meetingTypes:
						selectedMeetingTypes.length > 0 ? selectedMeetingTypes : undefined,
					keywordsInclude: parsedInclude.length > 0 ? parsedInclude : undefined,
					keywordsExclude: parsedExclude.length > 0 ? parsedExclude : undefined,
					alertFrequency,
					emailEnabled,
					agendaAlertsEnabled,
				});
				toast.success(`Subscribed to ${municipalityName}`);
			}
			onOpenChange(false);
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Failed to save subscription";
			toast.error(message);
		} finally {
			setIsSubmitting(false);
		}
	};
	const handleDelete = async () => {
		if (!existingSubscription) return;
		setIsDeleting(true);
		try {
			await removeSubscription({
				subscriptionId: existingSubscription._id,
			});
			toast.success("Unsubscribed");
			onOpenChange(false);
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Failed to unsubscribe";
			toast.error(message);
		} finally {
			setIsDeleting(false);
		}
	};
	return { isSubmitting, isDeleting, handleSave, handleDelete };
}

export type SubscriptionFormState = ReturnType<typeof useSubscriptionForm>;

export type SubscriptionModalView = SubscriptionModalProps &
	SubscriptionFormState &
	ReturnType<typeof useSubscriptionActions>;
