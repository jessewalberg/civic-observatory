import { Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function PricingHeader() {
	return (
		<div className="text-center mb-12">
			<Badge variant="secondary" className="mb-4">
				<Sparkles className="h-3 w-3 mr-1" />
				Simple Pricing
			</Badge>
			<h1 className="font-display text-4xl md:text-5xl font-bold text-foreground mb-4">
				Choose Your Plan
			</h1>
			<p className="text-lg text-muted-foreground max-w-2xl mx-auto">
				Start free and upgrade when you need more. No hidden fees, cancel
				anytime.
			</p>
		</div>
	);
}
