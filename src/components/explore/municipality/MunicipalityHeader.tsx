import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { motion } from "motion/react";
import { MunicipalityHeaderActions } from "./MunicipalityHeaderActions";
import { MunicipalityTitleBlock } from "./MunicipalityTitleBlock";
import type { MunicipalityDetailView } from "./useMunicipalityDetailData";

export function MunicipalityHeader({
	view,
	municipality,
}: {
	view: MunicipalityDetailView;
	municipality: NonNullable<MunicipalityDetailView["municipality"]>;
}) {
	return (
		<div className="border-b border-border bg-surface/50">
			<div className="container mx-auto px-4 py-8">
				{/* Back link */}
				<Link
					to="/explore"
					className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
				>
					<ArrowLeft className="h-4 w-4" />
					Back to Explore
				</Link>

				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.4 }}
				>
					{/* Title row */}
					<div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-4">
						<MunicipalityTitleBlock view={view} municipality={municipality} />

						{/* Actions */}
						<MunicipalityHeaderActions
							view={view}
							municipality={municipality}
						/>
					</div>
				</motion.div>
			</div>
		</div>
	);
}
