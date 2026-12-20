import { CheckCircle, XCircle } from "lucide-react";
import { motion } from "motion/react";
import { Card } from "@/components/ui/card";

export function PricingBanners({
	success,
	canceled,
}: {
	success: boolean;
	canceled: boolean;
}) {
	return (
		<>
			{success && (
				<motion.div
					initial={{ opacity: 0, y: -10 }}
					animate={{ opacity: 1, y: 0 }}
					className="mb-8"
				>
					<Card className="p-4 bg-emerald-500/10 border-emerald-500/20">
						<div className="flex items-center gap-3">
							<CheckCircle className="h-5 w-5 text-emerald-500" />
							<div>
								<p className="font-medium text-foreground">Welcome to Pro!</p>
								<p className="text-sm text-muted-foreground">
									Your subscription is now active. Enjoy unlimited access!
								</p>
							</div>
						</div>
					</Card>
				</motion.div>
			)}

			{canceled && (
				<motion.div
					initial={{ opacity: 0, y: -10 }}
					animate={{ opacity: 1, y: 0 }}
					className="mb-8"
				>
					<Card className="p-4 bg-amber-500/10 border-amber-500/20">
						<div className="flex items-center gap-3">
							<XCircle className="h-5 w-5 text-amber-500" />
							<div>
								<p className="font-medium text-foreground">Checkout canceled</p>
								<p className="text-sm text-muted-foreground">
									No worries! You can upgrade anytime when you're ready.
								</p>
							</div>
						</div>
					</Card>
				</motion.div>
			)}
		</>
	);
}
