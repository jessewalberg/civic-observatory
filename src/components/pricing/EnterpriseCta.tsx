import { Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function EnterpriseCta() {
	return (
		<Card className="p-6 mb-16 bg-muted/50">
			<div className="flex flex-col md:flex-row items-center justify-between gap-4">
				<div className="flex items-center gap-4">
					<div className="rounded-full bg-primary/10 p-3">
						<Building2 className="h-6 w-6 text-primary" />
					</div>
					<div>
						<h3 className="font-display text-lg font-semibold text-foreground">
							Need Enterprise Features?
						</h3>
						<p className="text-sm text-muted-foreground">
							Custom integrations, dedicated support, and volume pricing for
							organizations.
						</p>
					</div>
				</div>
				<Button variant="outline" asChild>
					<a href="mailto:enterprise@civicobservatory.com">Contact Sales</a>
				</Button>
			</div>
		</Card>
	);
}
