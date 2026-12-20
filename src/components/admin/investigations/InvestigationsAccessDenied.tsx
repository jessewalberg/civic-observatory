import { Link } from "@tanstack/react-router";
import { Shield } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";

export function InvestigationsAccessDenied() {
	return (
		<div className="min-h-screen bg-background flex items-center justify-center">
			<motion.div
				initial={{ opacity: 0, y: 20 }}
				animate={{ opacity: 1, y: 0 }}
				className="text-center max-w-md mx-auto px-4"
			>
				<div className="rounded-full bg-red-500/10 p-4 mb-4 mx-auto w-fit">
					<Shield className="h-8 w-8 text-red-400" />
				</div>
				<h1 className="font-display text-2xl font-bold text-foreground mb-2">
					Access Denied
				</h1>
				<p className="text-muted-foreground mb-6">
					You do not have admin privileges.
				</p>
				<Link to="/">
					<Button variant="outline">Return Home</Button>
				</Link>
			</motion.div>
		</div>
	);
}
