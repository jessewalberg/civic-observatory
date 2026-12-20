import { motion } from "motion/react";
import { MunicipalityCard } from "@/components/MunicipalityCard";

import type { ExploreView } from "./useExploreData";

export function ExploreMunicipalityGrid({ view }: { view: ExploreView }) {
	const { filteredMunicipalities, meetingCounts } = view;
	return (
		<motion.div
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			transition={{ delay: 0.1 }}
			className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
		>
			{filteredMunicipalities.map((municipality, index) => (
				<motion.div
					key={municipality._id}
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ delay: index * 0.03, duration: 0.3 }}
				>
					<MunicipalityCard
						id={municipality._id}
						slug={municipality.slug}
						name={municipality.name}
						state={municipality.state}
						county={municipality.county}
						population={municipality.population}
						isVerified={municipality.isVerified}
						coverageBadge={municipality.coverageBadge}
						meetingCount={meetingCounts[municipality._id] ?? 0}
					/>
				</motion.div>
			))}
		</motion.div>
	);
}
