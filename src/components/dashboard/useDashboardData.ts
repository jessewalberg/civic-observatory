import { useState } from "react";
import { useCommand, useRead } from "@/lib/data";
import { api } from "../../../server/api";

export function useDashboardData() {
	const user = useRead(api.functions.users.queries.current, {});
	// Get feed
	const feed = useRead(
		api.functions.alerts.queries.getFeed,
		user ? { limit: 20 } : "skip",
	);
	// Get alert counts
	const alertCounts = useRead(
		api.functions.alerts.queries.countByUser,
		user ? {} : "skip",
	);
	// Get subscription count
	const subscriptionCount = useRead(
		api.functions.subscriptions.queries.countByUser,
		user ? {} : "skip",
	);
	// Mutations
	const markAsRead = useCommand(api.functions.alerts.mutations.markAsRead);
	const markAllAsRead = useCommand(
		api.functions.alerts.mutations.markAllAsRead,
	);
	// Loading/action states
	const [isMarkingAllRead, setIsMarkingAllRead] = useState(false);
	const [optimisticUnreadCount, setOptimisticUnreadCount] = useState<
		number | null
	>(null);
	return {
		user,
		feed,
		alertCounts,
		subscriptionCount,
		markAsRead,
		markAllAsRead,
		isMarkingAllRead,
		setIsMarkingAllRead,
		optimisticUnreadCount,
		setOptimisticUnreadCount,
	};
}
