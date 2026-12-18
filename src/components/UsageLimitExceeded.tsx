import { AlertCircle, Clock } from "lucide-react";
import { motion } from "motion/react";
import { Card } from "@/components/ui/card";
import { ProBenefits } from "@/components/usageLimit/ProBenefits";
import { UsageLimitActions } from "@/components/usageLimit/UsageLimitActions";
import { formatResetTime } from "@/components/usageLimit/usageLimitFormat";

interface UsageLimitExceededProps {
	title: string;
	description: string;
	currentUsage: number;
	limit: number;
	resetsAt?: number;
	tier: "anonymous" | "free" | "pro";
	action: "summary_view" | "meeting_upload" | "api_request";
	signInUrl?: string;
}
const actionLabels: Record<string, string> = {
	summary_view: "summary views",
	meeting_upload: "meeting uploads",
	api_request: "API requests",
};
const tierLabels: Record<string, string> = {
	anonymous: "Anonymous",
	free: "Free",
	pro: "Pro",
};
export function UsageLimitExceeded({
	title,
	description,
	currentUsage,
	limit,
	resetsAt,
	tier,
	action,
	signInUrl,
}: UsageLimitExceededProps) {
	const actionLabel = actionLabels[action] || action;
	return (
		<div className="min-h-screen bg-background flex items-center justify-center p-4">
			<motion.div
				initial={{ opacity: 0, y: 20 }}
				animate={{ opacity: 1, y: 0 }}
				className="w-full max-w-lg"
			>
				<Card className="p-8">
					{/* Icon */}
					<div className="flex justify-center mb-6">
						<div className="rounded-full bg-amber-500/10 p-4">
							<AlertCircle className="h-8 w-8 text-amber-500" />
						</div>
					</div>

					{/* Title */}
					<h1 className="font-display text-2xl font-bold text-foreground text-center mb-2">
						{title}
					</h1>

					{/* Description */}
					<p className="text-muted-foreground text-center mb-6">
						{description}
					</p>

					{/* Usage Stats */}
					<div className="bg-muted/50 rounded-lg p-4 mb-6">
						<div className="flex items-center justify-between mb-2">
							<span className="text-sm text-muted-foreground">
								{tierLabels[tier]} Plan Usage
							</span>
							<span className="text-sm font-medium text-foreground">
								{currentUsage} / {limit} {actionLabel}
							</span>
						</div>
						<div className="w-full bg-muted rounded-full h-2">
							<div
								className="bg-amber-500 h-2 rounded-full"
								style={{ width: "100%" }}
							/>
						</div>
						{resetsAt && (
							<div className="flex items-center gap-1.5 mt-3 text-sm text-muted-foreground">
								<Clock className="h-4 w-4" />
								<span>Limit resets {formatResetTime(resetsAt)}</span>
							</div>
						)}
					</div>

					{/* Actions */}
					<UsageLimitActions
						tier={tier}
						actionLabel={actionLabel}
						signInUrl={signInUrl}
					/>

					{/* Pro Benefits (for non-pro users) */}
					{tier !== "pro" && <ProBenefits />}
				</Card>
			</motion.div>
		</div>
	);
}
