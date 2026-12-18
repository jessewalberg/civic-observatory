import { useState } from "react";
import { useCommand, useRead } from "@/lib/data";
import { api } from "../../../server/api";
import type { Subscription } from "./subscriptionTypes";

export function useSubscriptionsData() {
	const [editingSubscription, setEditingSubscription] =
		useState<Subscription | null>(null);
	// Get user
	const user = useRead(api.functions.users.queries.current, {});
	// Get subscriptions
	const subscriptions = useRead(
		api.functions.subscriptions.queries.listByUser,
		user ? {} : "skip",
	);
	// Get subscription count
	const subscriptionCount = useRead(
		api.functions.subscriptions.queries.countByUser,
		user ? {} : "skip",
	);
	// Mutations
	const toggleActive = useCommand(
		api.functions.subscriptions.mutations.toggleActive,
	);
	const removeSubscription = useCommand(
		api.functions.subscriptions.mutations.remove,
	);
	return {
		editingSubscription,
		setEditingSubscription,
		user,
		subscriptions,
		subscriptionCount,
		toggleActive,
		removeSubscription,
	};
}
