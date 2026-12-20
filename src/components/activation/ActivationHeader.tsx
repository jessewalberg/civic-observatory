import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ActivationHeader() {
	return (
		<div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
			<div>
				<div className="mb-3 flex items-center gap-3">
					<div className="rounded-full bg-primary/10 p-2">
						<Bell className="h-5 w-5 text-primary" />
					</div>
					<h1 className="font-display text-3xl font-bold text-foreground">
						Set up alerts
					</h1>
				</div>
				<p className="max-w-2xl text-muted-foreground">
					Pick a covered municipality, choose the issues you care about, and
					save the subscription that will fill your dashboard.
				</p>
			</div>
			<Button asChild variant="outline">
				<a href="/dashboard/subscriptions">Manage existing</a>
			</Button>
		</div>
	);
}
