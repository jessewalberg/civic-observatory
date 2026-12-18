import { Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { ActivationView } from "./useActivationHandlers";

export function ActivationCoverageCard({
	subscriptionCount,
}: {
	subscriptionCount: NonNullable<ActivationView["subscriptionCount"]>;
}) {
	return (
		<Card className="p-5">
			<div className="flex items-start gap-3">
				<div className="rounded-full bg-muted p-2">
					<Inbox className="h-5 w-5 text-muted-foreground" />
				</div>
				<div>
					<h2 className="font-display text-lg font-semibold text-foreground">
						Activation status
					</h2>
					<p className="mt-1 text-sm text-muted-foreground">
						{subscriptionCount.active > 0
							? "Your alert loop is active."
							: "Your dashboard starts filling after the first subscription."}
					</p>
				</div>
			</div>
			<Button asChild variant="outline" className="mt-5 w-full">
				<a href="/dashboard">Back to dashboard</a>
			</Button>
		</Card>
	);
}
