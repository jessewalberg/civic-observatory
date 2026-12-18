import type { useDashboardData } from "./useDashboardData";

export function useMarkAllRead({
	alertCounts,
	markAllAsRead,
	setIsMarkingAllRead,
	optimisticUnreadCount,
	setOptimisticUnreadCount,
}: Pick<
	ReturnType<typeof useDashboardData>,
	| "alertCounts"
	| "markAllAsRead"
	| "setIsMarkingAllRead"
	| "optimisticUnreadCount"
	| "setOptimisticUnreadCount"
>) {
	const handleMarkAllAsRead = async () => {
		// Optimistic update - immediately show 0 unread
		setIsMarkingAllRead(true);
		setOptimisticUnreadCount(0);
		try {
			await markAllAsRead({});
		} catch {
			// Revert optimistic update on error
			setOptimisticUnreadCount(null);
		} finally {
			setIsMarkingAllRead(false);
			// Clear optimistic state after a delay to let real data sync
			setTimeout(() => setOptimisticUnreadCount(null), 500);
		}
	};
	// Use optimistic count if available, otherwise real count
	const displayUnreadCount = optimisticUnreadCount ?? alertCounts?.unread ?? 0;
	return { handleMarkAllAsRead, displayUnreadCount };
}

export type DashboardView = ReturnType<typeof useDashboardData> &
	ReturnType<typeof useMarkAllRead>;
