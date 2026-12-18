import { motion } from "motion/react";

export function LandingBackground() {
	return (
		<div className="fixed inset-0 pointer-events-none overflow-hidden">
			<motion.div
				className="absolute -top-40 -right-40 h-96 w-96 rounded-full bg-primary/20 blur-[100px]"
				animate={{
					scale: [1, 1.2, 1],
					opacity: [0.2, 0.3, 0.2],
				}}
				transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
			/>
			<motion.div
				className="absolute top-1/3 -left-32 h-[500px] w-[500px] rounded-full bg-emerald-500/10 blur-[120px]"
				animate={{
					scale: [1, 1.1, 1],
					x: [0, 30, 0],
				}}
				transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
			/>
			<motion.div
				className="absolute bottom-0 right-1/4 h-[600px] w-[600px] rounded-full bg-blue-500/10 blur-[140px]"
				animate={{
					scale: [1, 1.15, 1],
					y: [0, -20, 0],
				}}
				transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
			/>
			<div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(255,107,74,0.08),_transparent_50%)]" />
			<div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_0%,rgba(10,10,11,0.8)_100%)]" />
		</div>
	);
}
