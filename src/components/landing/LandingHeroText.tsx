import { Link } from "@tanstack/react-router";
import {
	ArrowRight,
	Bell,
	ChevronRight,
	FileText,
	Shield,
	Zap,
} from "lucide-react";
import { motion } from "motion/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { LandingView } from "./useLandingData";

export function LandingHeroText({ view }: { view: LandingView }) {
	const { primarySetupCta } = view;
	return (
		<motion.div
			className="space-y-8"
			initial={{ opacity: 0, y: 20 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.6 }}
		>
			<motion.div
				initial={{ opacity: 0, y: 10 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ delay: 0.1 }}
			>
				<Badge
					variant="outline"
					className="gap-2 px-4 py-2 text-xs uppercase tracking-[0.2em] font-mono border-primary/30 bg-primary/5"
				>
					<Zap className="h-3 w-3 text-primary" />
					AI-Powered Civic Intelligence
				</Badge>
			</motion.div>

			<div className="space-y-4">
				<motion.h1
					className="text-5xl sm:text-6xl lg:text-7xl font-semibold leading-[0.92] tracking-tight"
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ delay: 0.2 }}
				>
					<span className="text-foreground">Democracy</span>
					<br />
					<span className="text-foreground">happens in</span>
					<br />
					<span className="text-primary">meetings.</span>
				</motion.h1>
				<motion.p
					className="text-xl text-muted-foreground max-w-lg leading-relaxed"
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ delay: 0.3 }}
				>
					Most people miss them. With Civic Observatory, you won't. Get
					AI-powered summaries of city councils, school boards, and planning
					commissions—delivered to your inbox.
				</motion.p>
			</div>

			<motion.div
				className="flex flex-wrap gap-4"
				initial={{ opacity: 0, y: 20 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ delay: 0.4 }}
			>
				<Button size="lg" className="gap-2 text-base px-8" asChild>
					<a href={primarySetupCta.href}>
						{primarySetupCta.label}
						<ArrowRight className="h-4 w-4" />
					</a>
				</Button>
				<Button size="lg" variant="outline" className="gap-2 text-base" asChild>
					<Link to="/pricing">
						View Pricing
						<ChevronRight className="h-4 w-4" />
					</Link>
				</Button>
			</motion.div>

			<motion.div
				className="flex items-center gap-6 text-sm text-muted-foreground pt-4"
				initial={{ opacity: 0 }}
				animate={{ opacity: 1 }}
				transition={{ delay: 0.5 }}
			>
				<div className="flex items-center gap-2">
					<FileText className="h-4 w-4 text-primary" />
					<span>Source-backed briefs</span>
				</div>
				<div className="h-4 w-px bg-border" />
				<div className="flex items-center gap-2">
					<Bell className="h-4 w-4 text-primary" />
					<span>Custom alerts</span>
				</div>
				<div className="h-4 w-px bg-border" />
				<div className="flex items-center gap-2">
					<Shield className="h-4 w-4 text-primary" />
					<span>Free tier</span>
				</div>
			</motion.div>
		</motion.div>
	);
}
