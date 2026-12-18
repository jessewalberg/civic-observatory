import { Link } from "@tanstack/react-router";
import { Server } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ScrapersHeader() {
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
					<Server className="h-5 w-5 text-primary" />
				</div>
				<h1 className="font-display text-3xl font-bold text-foreground">
					Scraper Admin
				</h1>
			</div>
			<p className="text-muted-foreground">
				Monitor and manage web scrapers for municipal meeting data.
			</p>
		</div>
	);
}
