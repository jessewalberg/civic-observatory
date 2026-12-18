import { Link } from "@tanstack/react-router";
import { Users } from "lucide-react";
import { Button } from "@/components/ui/button";

export function UsersHeader() {
	return (
		<div className="mb-8">
			<div className="flex items-center gap-3 mb-2">
				<Link to="/admin">
					<Button variant="ghost" size="sm">
						← Admin
					</Button>
				</Link>
			</div>
			<div className="flex items-center gap-3">
				<div className="rounded-full bg-primary/10 p-2">
					<Users className="h-5 w-5 text-primary" />
				</div>
				<h1 className="font-display text-3xl font-bold text-foreground">
					User Management
				</h1>
			</div>
		</div>
	);
}
