import { Bell, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SubscriptionsHeader() {
	return (
		<div className="flex items-center justify-between mb-8">
			<div>
				<div className="flex items-center gap-3 mb-2">
					<div className="rounded-full bg-primary/10 p-2">
						<Bell className="h-5 w-5 text-primary" />
					</div>
					<h1 className="font-display text-3xl font-bold text-foreground">
						Subscriptions
					</h1>
				</div>
				<p className="text-muted-foreground">
					Manage your municipality subscriptions and notification preferences.
				</p>
			</div>
			<a href="/dashboard/activate">
				<Button>
					<Plus className="h-4 w-4 mr-2" />
					Add New
				</Button>
			</a>
		</div>
	);
}
