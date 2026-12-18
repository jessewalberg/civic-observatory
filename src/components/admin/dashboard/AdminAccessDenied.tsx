import { Link } from "@tanstack/react-router";
import { Loader2, Shield } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";

import type { AdminDashboardView } from "./useMunicipalityTotals";

export function AdminAccessDenied({ view }: { view: AdminDashboardView }) {
	const { bootstrapStatus, handleClaimInitialAdmin, isClaimingAdmin } = view;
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
					You do not have admin privileges to access this page.
				</p>
				{bootstrapStatus?.canClaimInitialAdmin && (
					<div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 mb-4 text-left">
						<p className="text-sm text-amber-100">
							No admin users exist yet. You can claim initial admin access for
							this environment.
						</p>
						<Button
							className="mt-3"
							onClick={handleClaimInitialAdmin}
							disabled={isClaimingAdmin}
						>
							{isClaimingAdmin ? (
								<>
									<Loader2 className="h-4 w-4 mr-2 animate-spin" />
									Claiming...
								</>
							) : (
								"Claim Initial Admin"
							)}
						</Button>
					</div>
				)}
				<Link to="/">
					<Button variant="outline">Return Home</Button>
				</Link>
			</motion.div>
		</div>
	);
}
