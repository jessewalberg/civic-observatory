import { Link } from "@tanstack/react-router";
import { Building2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

import type { MunicipalitiesView } from "./useMunicipalityToggleActions";

export function MunicipalitiesHeader({ view }: { view: MunicipalitiesView }) {
	const { setIsCreateOpen } = view;
	return (
		<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
			<div>
				<div className="flex items-center gap-3 mb-2">
					<Link to="/admin">
						<Button variant="ghost" size="sm">
							← Admin
						</Button>
					</Link>
				</div>
				<div className="flex items-center gap-3">
					<div className="rounded-full bg-primary/10 p-2">
						<Building2 className="h-5 w-5 text-primary" />
					</div>
					<h1 className="font-display text-3xl font-bold text-foreground">
						Municipalities
					</h1>
				</div>
			</div>
			<Button onClick={() => setIsCreateOpen(true)}>
				<Plus className="h-4 w-4 mr-2" />
				Add Municipality
			</Button>
		</div>
	);
}
