import { motion } from "motion/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { audiences } from "./landingData";

export function LandingAudiences() {
	return (
		<section className="border-t border-border/50 bg-gradient-to-b from-muted/30 to-background">
			<div className="mx-auto max-w-7xl px-6 py-24">
				<motion.div
					className="text-center mb-16"
					initial={{ opacity: 0, y: 20 }}
					whileInView={{ opacity: 1, y: 0 }}
					viewport={{ once: true }}
				>
					<h2 className="text-3xl md:text-4xl font-semibold mb-4">
						Built for everyone who cares
					</h2>
					<p className="text-muted-foreground text-lg max-w-2xl mx-auto">
						Whether you're covering city hall or just trying to understand why
						your street got repaved, Civic Observatory has you covered.
					</p>
				</motion.div>

				<div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
					{audiences.map((audience, index) => (
						<motion.div
							key={audience.title}
							initial={{ opacity: 0, y: 30 }}
							whileInView={{ opacity: 1, y: 0 }}
							viewport={{ once: true }}
							transition={{ delay: index * 0.1 }}
						>
							<Card className="h-full border-border/50 hover:border-border transition-colors">
								<CardHeader>
									<div
										className={`h-12 w-12 rounded-xl bg-muted flex items-center justify-center mb-2`}
									>
										<audience.icon className={`h-6 w-6 ${audience.color}`} />
									</div>
									<CardTitle className="text-lg">{audience.title}</CardTitle>
								</CardHeader>
								<CardContent>
									<p className="text-sm text-muted-foreground">
										{audience.description}
									</p>
								</CardContent>
							</Card>
						</motion.div>
					))}
				</div>
			</div>
		</section>
	);
}
