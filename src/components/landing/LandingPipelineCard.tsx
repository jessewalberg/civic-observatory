import { Link } from "@tanstack/react-router";
import { ArrowRight, Bell, FileText, Zap } from "lucide-react";
import { motion } from "motion/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export function LandingPipelineCard() {
	return (
		<motion.div
			className="relative"
			initial={{ opacity: 0, scale: 0.95 }}
			animate={{ opacity: 1, scale: 1 }}
			transition={{ delay: 0.3, duration: 0.5 }}
		>
			<div className="absolute -inset-4 bg-gradient-to-r from-primary/20 via-transparent to-emerald-500/20 rounded-3xl blur-2xl opacity-40" />
			<Card className="relative border-border/50 bg-card/90 backdrop-blur-xl shadow-2xl overflow-hidden">
				<div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
				<CardHeader className="pb-4">
					<div className="flex items-center justify-between">
						<div className="flex items-center gap-2">
							<div className="h-3 w-3 rounded-full bg-red-500" />
							<div className="h-3 w-3 rounded-full bg-yellow-500" />
							<div className="h-3 w-3 rounded-full bg-green-500" />
						</div>
						<Badge variant="secondary" className="text-xs">
							Civic Signal Pipeline
						</Badge>
					</div>
				</CardHeader>
				<CardContent className="space-y-4">
					{[
						{
							title: "Collect public records",
							description:
								"Agendas, packets, minutes, and transcripts from supported municipalities.",
							icon: FileText,
						},
						{
							title: "Summarize decisions",
							description:
								"Key votes, discussion themes, and action items in a scan-friendly brief.",
							icon: Zap,
						},
						{
							title: "Send topic alerts",
							description:
								"Subscribers hear about housing, budgets, zoning, and other tracked issues.",
							icon: Bell,
						},
					].map((item, index) => (
						<motion.div
							key={item.title}
							className="p-4 rounded-xl bg-muted/50 border border-border/50 space-y-3"
							initial={{ opacity: 0, x: 20 }}
							animate={{ opacity: 1, x: 0 }}
							transition={{ delay: 0.5 + index * 0.1 }}
						>
							<div className="flex items-start justify-between gap-4">
								<div className="rounded-lg bg-primary/10 p-2">
									<item.icon className="h-4 w-4 text-primary" />
								</div>
								<div className="space-y-1 flex-1">
									<p className="font-medium text-sm leading-snug">
										{item.title}
									</p>
									<p className="text-xs text-muted-foreground leading-relaxed">
										{item.description}
									</p>
								</div>
							</div>
						</motion.div>
					))}
					<div className="text-center pt-2">
						<Button
							variant="ghost"
							size="sm"
							className="text-primary gap-1"
							asChild
						>
							<Link to="/explore">
								View all meetings
								<ArrowRight className="h-3 w-3" />
							</Link>
						</Button>
					</div>
				</CardContent>
			</Card>
		</motion.div>
	);
}
