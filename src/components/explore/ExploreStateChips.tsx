import { motion } from "motion/react";
import { Button } from "@/components/ui/button";

import type { ExploreView } from "./useExploreData";

export function ExploreStateChips({ view }: { view: ExploreView }) {
	const { selectedState, setSelectedState, availableStates } = view;
	return (
		<motion.div
			initial={{ opacity: 0, y: -10 }}
			animate={{ opacity: 1, y: 0 }}
			className="flex flex-wrap gap-2 mb-6"
		>
			<Button
				variant={!selectedState ? "default" : "outline"}
				size="sm"
				onClick={() => setSelectedState("")}
				className="h-8"
			>
				All States
			</Button>
			{availableStates.map((state) => (
				<Button
					key={state}
					variant={selectedState === state ? "default" : "outline"}
					size="sm"
					onClick={() => setSelectedState(state === selectedState ? "" : state)}
					className="h-8"
				>
					{state}
				</Button>
			))}
		</motion.div>
	);
}
