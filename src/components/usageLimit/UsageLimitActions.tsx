import { Link } from "@tanstack/react-router";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export function UsageLimitActions({
	tier,
	actionLabel,
	signInUrl,
}: {
	tier: "anonymous" | "free" | "pro";
	actionLabel: string;
	signInUrl?: string;
}) {
	const isAnonymous = tier === "anonymous";
	const isFree = tier === "free";
	return (
		<div className="space-y-3">
			{isAnonymous ? (
				<>
					<p className="text-sm text-center text-muted-foreground mb-4">
						Sign in to get{" "}
						<span className="text-foreground font-medium">
							50 free views per day
						</span>
						, or upgrade to Pro for unlimited access.
					</p>
					<a href={signInUrl} className="block">
						<Button className="w-full" size="lg">
							Sign In for More Views
							<ArrowRight className="ml-2 h-4 w-4" />
						</Button>
					</a>
					<Link to="/pricing">
						<Button variant="outline" className="w-full" size="lg">
							<Sparkles className="mr-2 h-4 w-4" />
							View Pro Plan
						</Button>
					</Link>
				</>
			) : isFree ? (
				<>
					<p className="text-sm text-center text-muted-foreground mb-4">
						Upgrade to Pro for{" "}
						<span className="text-foreground font-medium">
							unlimited {actionLabel}
						</span>{" "}
						and more features.
					</p>
					<Link to="/pricing">
						<Button className="w-full" size="lg">
							<Sparkles className="mr-2 h-4 w-4" />
							Upgrade to Pro - $15/mo
						</Button>
					</Link>
					<Link to="/explore">
						<Button variant="outline" className="w-full" size="lg">
							Back to Explore
						</Button>
					</Link>
				</>
			) : (
				<>
					<p className="text-sm text-center text-muted-foreground mb-4">
						You've reached your plan limit. Contact support if you need higher
						limits.
					</p>
					<Link to="/explore">
						<Button variant="outline" className="w-full" size="lg">
							Back to Explore
						</Button>
					</Link>
				</>
			)}
		</div>
	);
}
