import { Link } from "@tanstack/react-router";
import { Building2 } from "lucide-react";

export function LandingFooter() {
	return (
		<footer className="border-t border-border/50">
			<div className="mx-auto max-w-7xl px-6 py-12">
				<div className="flex flex-col md:flex-row items-center justify-between gap-6">
					<div className="flex items-center gap-2">
						<Building2 className="h-5 w-5 text-primary" />
						<span className="font-display font-semibold">
							Civic Observatory
						</span>
					</div>
					<div className="flex items-center gap-8 text-sm text-muted-foreground">
						<Link
							to="/explore"
							className="hover:text-foreground transition-colors"
						>
							Explore
						</Link>
						<Link
							to="/pricing"
							className="hover:text-foreground transition-colors"
						>
							Pricing
						</Link>
						<span className="hover:text-foreground transition-colors cursor-default">
							Privacy
						</span>
						<span className="hover:text-foreground transition-colors cursor-default">
							Terms
						</span>
					</div>
					<p className="text-sm text-muted-foreground">
						© {new Date().getFullYear()} Civic Observatory. All rights reserved.
					</p>
				</div>
			</div>
		</footer>
	);
}
