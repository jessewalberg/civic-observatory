import { motion } from "motion/react";

export function ExploreHeader() {
	return (
		<div className="border-b border-border bg-surface/50">
			<div className="container mx-auto px-4 py-12">
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.5 }}
					className="max-w-2xl"
				>
					<h1 className="font-display text-4xl font-bold text-foreground mb-3">
						Explore Municipalities
					</h1>
					<p className="text-lg text-muted-foreground">
						Browse local government meetings from cities and towns across the
						country. Search by name or filter by state.
					</p>
				</motion.div>
			</div>
		</div>
	);
}
