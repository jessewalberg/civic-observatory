import { Link } from "@tanstack/react-router";
import { ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";

export function RequestsHeader() {
	return (
		<div>
			<div className="mb-2 flex items-center gap-3">
				<Link to="/admin">
					<Button variant="ghost" size="sm">
						← Admin
					</Button>
				</Link>
			</div>
			<div className="mb-2 flex items-center gap-3">
				<div className="rounded-full bg-primary/10 p-2">
					<ClipboardList className="h-5 w-5 text-primary" />
				</div>
				<h1 className="font-display text-3xl font-bold text-foreground">
					Coverage Requests
				</h1>
			</div>
			<p className="max-w-3xl text-muted-foreground">
				Prioritize requested municipalities, seed setup rows, and close the loop
				when requested coverage goes active.
			</p>
		</div>
	);
}
