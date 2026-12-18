import { LandingHeroText } from "./LandingHeroText";
import { LandingPipelineCard } from "./LandingPipelineCard";
import type { LandingView } from "./useLandingData";

export function LandingHero({ view }: { view: LandingView }) {
	return (
		<section className="mx-auto max-w-7xl px-6 pb-24 pt-20 lg:pt-28">
			<div className="grid gap-16 lg:grid-cols-2 lg:gap-12 items-center">
				{/* Left column - Hero text */}
				<LandingHeroText view={view} />

				{/* Right column - Workflow visual */}
				<LandingPipelineCard />
			</div>
		</section>
	);
}
