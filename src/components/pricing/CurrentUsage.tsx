import { Zap } from "lucide-react";
import { motion } from "motion/react";
import { UsageProgressBar } from "@/components/UsageProgressBar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useRead } from "@/lib/data";
import { api } from "../../../server/api";

export function CurrentUsage() {
	const usageStats = useRead(api.functions.usage.queries.getUsageStats, {});
	if (!usageStats) return null;
	const isPro = usageStats.tier === "pro";
	return (
		<motion.div
			initial={{ opacity: 0, y: 10 }}
			animate={{ opacity: 1, y: 0 }}
			className="mb-8"
		>
			<Card className="p-6 bg-primary/5 border-primary/20">
				<div className="flex items-center justify-between mb-4">
					<div className="flex items-center gap-3">
						<div className="rounded-full bg-primary/10 p-2">
							<Zap className="h-5 w-5 text-primary" />
						</div>
						<div>
							<h3 className="font-display font-semibold text-foreground">
								Your Current Usage
							</h3>
							<p className="text-sm text-muted-foreground">
								You're on the{" "}
								<span className="text-foreground font-medium capitalize">
									{usageStats.tier}
								</span>{" "}
								plan
							</p>
						</div>
					</div>
					{!isPro && (
						<Badge className="bg-primary text-primary-foreground">
							Upgrade for more
						</Badge>
					)}
				</div>

				<div className="grid sm:grid-cols-2 gap-4">
					<UsageProgressBar
						current={usageStats.summary_view.current}
						limit={usageStats.summary_view.limit}
						label="Summary Views Today"
						size="md"
					/>
					<UsageProgressBar
						current={usageStats.meeting_upload.current}
						limit={usageStats.meeting_upload.limit}
						label="Uploads This Month"
						size="md"
					/>
				</div>

				{usageStats.summary_view.resetsAt &&
					usageStats.summary_view.limit !== Infinity && (
						<p className="text-xs text-muted-foreground mt-3">
							Daily views reset{" "}
							{formatResetTime(usageStats.summary_view.resetsAt)}
						</p>
					)}
			</Card>
		</motion.div>
	);
}

function formatResetTime(timestamp: number): string {
	const now = Date.now();
	const diffMs = timestamp - now;
	const diffHours = Math.ceil(diffMs / (1000 * 60 * 60));
	const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
	if (diffHours < 1) return "soon";
	if (diffHours < 24)
		return `in ${diffHours} hour${diffHours !== 1 ? "s" : ""}`;
	if (diffDays < 7) return `in ${diffDays} day${diffDays !== 1 ? "s" : ""}`;
	return `on ${new Date(timestamp).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
}
