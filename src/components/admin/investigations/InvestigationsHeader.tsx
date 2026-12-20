import { Link } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";

export function InvestigationsHeader() {
	return (
		<div className="mb-8">
			<div className="flex items-center gap-3 mb-2">
				<Link to="/admin">
					<Button variant="ghost" size="sm">
						← Admin
					</Button>
				</Link>
			</div>
			<div className="flex items-center gap-3 mb-2">
				<div className="rounded-full bg-primary/10 p-2">
					<Search className="h-5 w-5 text-primary" />
				</div>
				<h1 className="font-display text-3xl font-bold text-foreground">
					Meeting Investigations
				</h1>
			</div>
			<p className="text-muted-foreground">
				Audit summary coverage and requeue failed/skipped meetings.
			</p>
		</div>
	);
}
