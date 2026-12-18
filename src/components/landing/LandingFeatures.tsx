import { Bell, FileText, MapPin, Zap } from "lucide-react";
import { motion } from "motion/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function LandingFeatures() {
	return (
		<section className="mx-auto max-w-7xl px-6 py-24">
			<motion.div
				className="text-center mb-16"
				initial={{ opacity: 0, y: 20 }}
				whileInView={{ opacity: 1, y: 0 }}
				viewport={{ once: true }}
			>
				<h2 className="text-3xl md:text-4xl font-semibold mb-4">
					Your Local Government,{" "}
					<span className="text-primary">Summarized</span>
				</h2>
				<p className="text-muted-foreground text-lg max-w-2xl mx-auto">
					Spend less time digging through agendas and recordings. Get straight
					to what matters.
				</p>
			</motion.div>

			<div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
				{[
					{
						title: "Find",
						description:
							"Discover municipalities and meeting types that matter to you. From city councils to school boards.",
						icon: MapPin,
						color: "text-blue-400",
						bg: "bg-blue-500/10",
					},
					{
						title: "Summarize",
						description:
							"AI reads every agenda, transcript, and minutes. Get key decisions, votes, and action items.",
						icon: Zap,
						color: "text-primary",
						bg: "bg-primary/10",
					},
					{
						title: "Browse",
						description:
							"Search by topic, date, or municipality. Filter to find exactly what you're looking for.",
						icon: FileText,
						color: "text-emerald-400",
						bg: "bg-emerald-500/10",
					},
					{
						title: "Alert",
						description:
							"Get notified when topics you care about are discussed. Instant or daily digest options.",
						icon: Bell,
						color: "text-amber-400",
						bg: "bg-amber-500/10",
					},
				].map((item, index) => (
					<motion.div
						key={item.title}
						initial={{ opacity: 0, y: 30 }}
						whileInView={{ opacity: 1, y: 0 }}
						viewport={{ once: true }}
						transition={{ delay: index * 0.1 }}
					>
						<Card className="h-full border-border/50 bg-gradient-to-b from-card to-card/50 hover:border-primary/30 transition-colors">
							<CardHeader>
								<div
									className={`h-12 w-12 rounded-xl ${item.bg} flex items-center justify-center mb-3`}
								>
									<item.icon className={`h-6 w-6 ${item.color}`} />
								</div>
								<CardTitle className="text-xl">{item.title}</CardTitle>
							</CardHeader>
							<CardContent>
								<p className="text-muted-foreground text-sm">
									{item.description}
								</p>
							</CardContent>
						</Card>
					</motion.div>
				))}
			</div>
		</section>
	);
}
