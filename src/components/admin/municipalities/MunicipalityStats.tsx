import { Card } from "@/components/ui/card";

import type { MunicipalitiesView } from "./useMunicipalityToggleActions";

export function MunicipalityStats({ view }: { view: MunicipalitiesView }) {
	const { municipalities, filteredMunicipalities } = view;
	return (
		<div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
			<Card className="p-4">
				<p className="text-2xl font-bold text-foreground">
					{municipalities?.length ?? 0}
				</p>
				<p className="text-xs text-muted-foreground">Total</p>
			</Card>
			<Card className="p-4">
				<p className="text-2xl font-bold text-emerald-400">
					{municipalities?.filter((m) => m.isActive).length ?? 0}
				</p>
				<p className="text-xs text-muted-foreground">Active</p>
			</Card>
			<Card className="p-4">
				<p className="text-2xl font-bold text-blue-400">
					{municipalities?.filter((m) => m.isVerified).length ?? 0}
				</p>
				<p className="text-xs text-muted-foreground">Verified</p>
			</Card>
			<Card className="p-4">
				<p className="text-2xl font-bold text-amber-400">
					{filteredMunicipalities?.length ?? 0}
				</p>
				<p className="text-xs text-muted-foreground">Showing</p>
			</Card>
		</div>
	);
}
