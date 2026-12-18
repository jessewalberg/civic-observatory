import { Building2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SubscriptionEmptyState() {
	return (
		<div className="p-8 text-center">
			<div className="rounded-full bg-muted p-4 mb-4 mx-auto w-fit">
				<Building2 className="h-8 w-8 text-muted-foreground" />
			</div>
			<h3 className="font-display text-xl font-semibold text-foreground mb-2">
				No subscriptions yet
			</h3>
			<p className="text-muted-foreground mb-4">
				Subscribe to municipalities to get notified about new meeting summaries.
			</p>
			<a href="/dashboard/activate">
				<Button>
					<Plus className="h-4 w-4 mr-2" />
					Set Up Alerts
				</Button>
			</a>
		</div>
	);
}
