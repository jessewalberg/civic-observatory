import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export function TopicNotFound() {
	return (
		<div className="min-h-screen bg-background">
			<div className="container mx-auto px-4 py-16">
				<div className="max-w-xl">
					<h1 className="font-display text-3xl font-bold text-foreground">
						Topic not found
					</h1>
					<Link
						to="/search"
						search={{ q: undefined }}
						className="mt-6 inline-flex"
					>
						<Button variant="outline">
							<ArrowLeft className="mr-2 h-4 w-4" />
							Search summaries
						</Button>
					</Link>
				</div>
			</div>
		</div>
	);
}
