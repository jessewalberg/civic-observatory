import { Bell, BellOff, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TableCell } from "@/components/ui/table";
import type { SubscriptionsView } from "./useSubscriptionActions";

export function SubscriptionRowActions({
	view,
	subscription,
}: {
	view: SubscriptionsView;
	subscription: NonNullable<SubscriptionsView["subscriptions"]>[number];
}) {
	const { handleToggleActive, setEditingSubscription, handleDelete } = view;
	return (
		<TableCell className="text-right">
			<div className="flex items-center justify-end gap-1">
				<Button
					variant="ghost"
					size="sm"
					onClick={() => handleToggleActive(subscription)}
					title={subscription.isActive ? "Pause" : "Activate"}
				>
					{subscription.isActive ? (
						<BellOff className="h-4 w-4" />
					) : (
						<Bell className="h-4 w-4" />
					)}
				</Button>
				<Button
					variant="ghost"
					size="sm"
					onClick={() => setEditingSubscription(subscription)}
					title="Edit"
				>
					<Pencil className="h-4 w-4" />
				</Button>
				<Button
					variant="ghost"
					size="sm"
					onClick={() => handleDelete(subscription)}
					title="Delete"
					className="text-destructive hover:text-destructive"
				>
					<Trash2 className="h-4 w-4" />
				</Button>
			</div>
		</TableCell>
	);
}
