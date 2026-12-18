import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";

import type { LandingView } from "./useLandingData";

export function LandingCta({ view }: { view: LandingView }) {
	const { primarySetupCta } = view;
	return (
		<section className="mx-auto max-w-7xl px-6 py-24">
			<motion.div
				className="relative overflow-hidden rounded-3xl"
				initial={{ opacity: 0, y: 30 }}
				whileInView={{ opacity: 1, y: 0 }}
				viewport={{ once: true }}
			>
				<div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-primary/10 to-emerald-500/20" />
				<div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(255,107,74,0.3),_transparent_50%)]" />
				<div className="absolute inset-0 backdrop-blur-3xl" />

				<div className="relative px-8 py-16 md:px-16 md:py-20 text-center">
					<motion.div
						initial={{ opacity: 0, scale: 0.9 }}
						whileInView={{ opacity: 1, scale: 1 }}
						viewport={{ once: true }}
						transition={{ delay: 0.2 }}
					>
						<h2 className="text-3xl md:text-5xl font-semibold mb-6">
							Your community is making decisions.
							<br />
							<span className="text-primary">Are you paying attention?</span>
						</h2>
						<p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
							Start with supported municipalities, follow the topics you care
							about, and get alerts when new summaries match.
						</p>
						<div className="flex flex-wrap justify-center gap-4">
							<Button size="lg" className="gap-2 text-base px-10" asChild>
								<a href={primarySetupCta.href}>
									{primarySetupCta.label}
									<ArrowRight className="h-4 w-4" />
								</a>
							</Button>
							<Button
								size="lg"
								variant="outline"
								className="gap-2 text-base"
								asChild
							>
								<Link to="/pricing">View Pricing</Link>
							</Button>
						</div>
						<p className="text-sm text-muted-foreground mt-6">
							No credit card required • 50 free summary views per day
						</p>
					</motion.div>
				</div>
			</motion.div>
		</section>
	);
}
