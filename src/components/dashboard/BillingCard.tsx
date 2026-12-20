import { CreditCard, Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LoadingButton } from "@/components/ui/loading-button";
import { useCommand } from "@/lib/data";
import { api } from "../../../server/api";

export function BillingCard({ tier }: { tier: string }) {
	const [isLoading, setIsLoading] = useState(false);
	const createPortalSession = useCommand(
		api.functions.stripe.actions.createPortalSession,
	);
	const handleManageBilling = async () => {
		setIsLoading(true);
		try {
			const { url } = await createPortalSession({});
			if (url) {
				window.location.href = url;
			}
		} catch (error) {
			console.error("Failed to open billing portal:", error);
			toast.error("Failed to open billing portal. Please try again.");
			setIsLoading(false);
		}
	};
	if (tier === "pro") {
		return (
			<Card className="p-4 mb-8 bg-primary/5 border-primary/20">
				<div className="flex items-center justify-between">
					<div className="flex items-center gap-3">
						<div className="rounded-full bg-primary/10 p-2">
							<CreditCard className="h-5 w-5 text-primary" />
						</div>
						<div>
							<div className="flex items-center gap-2">
								<h3 className="font-display font-semibold text-foreground">
									Pro Plan
								</h3>
								<Badge className="bg-primary text-primary-foreground text-xs">
									Active
								</Badge>
							</div>
							<p className="text-sm text-muted-foreground">
								Manage your subscription, payment method, and invoices
							</p>
						</div>
					</div>
					<LoadingButton
						variant="outline"
						onClick={handleManageBilling}
						loading={isLoading}
						loadingText="Opening..."
					>
						<CreditCard className="h-4 w-4 mr-2" />
						Manage Billing
					</LoadingButton>
				</div>
			</Card>
		);
	}
	// Free tier - show upgrade prompt
	return (
		<Card className="p-4 mb-8 border-dashed">
			<div className="flex items-center justify-between">
				<div className="flex items-center gap-3">
					<div className="rounded-full bg-muted p-2">
						<Sparkles className="h-5 w-5 text-muted-foreground" />
					</div>
					<div>
						<h3 className="font-display font-semibold text-foreground">
							Free Plan
						</h3>
						<p className="text-sm text-muted-foreground">
							Upgrade to Pro for unlimited access and immediate alerts
						</p>
					</div>
				</div>
				<a href="/pricing">
					<Button>
						<Sparkles className="h-4 w-4 mr-2" />
						Upgrade to Pro
					</Button>
				</a>
			</div>
		</Card>
	);
}
