import { Bell, CheckCheck } from "lucide-react";
import { LoadingButton } from "@/components/ui/loading-button";

import type { DashboardView } from "./useMarkAllRead";

export function DashboardHeader({ view }: { view: DashboardView }) {
	const { displayUnreadCount, handleMarkAllAsRead, isMarkingAllRead } = view;
	return (
		<div className="flex items-center justify-between mb-8">
			<div>
				<div className="flex items-center gap-3 mb-2">
					<div className="rounded-full bg-primary/10 p-2">
						<Bell className="h-5 w-5 text-primary" />
					</div>
					<h1 className="font-display text-3xl font-bold text-foreground">
						Dashboard
					</h1>
				</div>
				<p className="text-muted-foreground">
					Your personalized feed of local government updates.
				</p>
			</div>
			{displayUnreadCount > 0 && (
				<LoadingButton
					variant="outline"
					onClick={handleMarkAllAsRead}
					loading={isMarkingAllRead}
					loadingText="Marking..."
				>
					<CheckCheck className="h-4 w-4 mr-2" />
					Mark All Read
				</LoadingButton>
			)}
		</div>
	);
}
