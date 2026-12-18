import { Shield } from "lucide-react";

export function AdminHeader() {
	return (
		<div className="mb-8">
			<div className="flex items-center gap-3 mb-2">
				<div className="rounded-full bg-primary/10 p-2">
					<Shield className="h-5 w-5 text-primary" />
				</div>
				<h1 className="font-display text-3xl font-bold text-foreground">
					Admin Dashboard
				</h1>
			</div>
			<p className="text-muted-foreground">
				Overview of Civic Observatory platform metrics and management.
			</p>
		</div>
	);
}
