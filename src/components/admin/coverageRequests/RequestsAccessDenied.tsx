import { Link } from "@tanstack/react-router";
import { Shield } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";

export function RequestsAccessDenied() {
	return (
		<div className="flex min-h-screen items-center justify-center bg-background">
			<motion.div
				initial={{ opacity: 0, y: 20 }}
				animate={{ opacity: 1, y: 0 }}
				className="mx-auto max-w-md px-4 text-center"
			>
				<div className="mx-auto mb-4 w-fit rounded-full bg-red-500/10 p-4">
					<Shield className="h-8 w-8 text-red-400" />
				</div>
				<h1 className="mb-2 font-display text-2xl font-bold text-foreground">
					Access Denied
				</h1>
				<p className="mb-6 text-muted-foreground">
					Coverage requests are restricted to administrators.
				</p>
				<Link to="/">
					<Button variant="outline">Return Home</Button>
				</Link>
			</motion.div>
		</div>
	);
}
