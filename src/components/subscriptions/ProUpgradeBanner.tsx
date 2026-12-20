import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function ProUpgradeBanner() {
	return (
		<Card className="mt-6 p-6 border-primary/50 bg-primary/5">
			<div className="flex items-center justify-between">
				<div>
					<h3 className="font-display text-lg font-semibold text-foreground mb-1">
						Upgrade to Pro
					</h3>
					<p className="text-sm text-muted-foreground">
						Get unlimited subscriptions, immediate alerts, and more.
					</p>
				</div>
				<a href="/pricing">
					<Button>Upgrade</Button>
				</a>
			</div>
		</Card>
	);
}
