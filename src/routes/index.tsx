import { createFileRoute } from "@tanstack/react-router";
import { LandingAudiences } from "@/components/landing/LandingAudiences";
import { LandingBackground } from "@/components/landing/LandingBackground";
import { LandingCta } from "@/components/landing/LandingCta";
import { LandingFeatures } from "@/components/landing/LandingFeatures";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { LandingHero } from "@/components/landing/LandingHero";
import { LandingSourceProof } from "@/components/landing/LandingSourceProof";
import { useLandingData } from "@/components/landing/useLandingData";
import { canonicalLink, generateHomeJsonLd } from "@/lib/seo";

export const Route = createFileRoute("/")({
	component: LandingPage,
	head: () => {
		const title = "Civic Observatory - Municipal Meeting Summarizer";
		const description =
			"AI-powered summaries of local government meetings. Stay informed about city councils, school boards, and planning commissions in your community.";
		return {
			meta: [
				{ title },
				{ name: "description", content: description },
				{ property: "og:title", content: title },
				{ property: "og:description", content: description },
				{ property: "og:type", content: "website" },
				{ property: "og:site_name", content: "Civic Observatory" },
				{ name: "twitter:card", content: "summary_large_image" },
				{ name: "twitter:title", content: title },
				{ name: "twitter:description", content: description },
				{
					name: "keywords",
					content:
						"local government, municipal meetings, city council, school board, planning commission, AI summaries, civic engagement",
				},
			],
			scripts: [
				{
					type: "application/ld+json",
					children: JSON.stringify(generateHomeJsonLd()),
				},
			],
			links: [canonicalLink("/")],
		};
	},
});
function LandingPage() {
	const view = useLandingData();
	return (
		<div className="min-h-screen bg-background text-foreground overflow-hidden">
			{/* Animated background */}
			<LandingBackground />

			<main className="relative">
				{/* Hero Section */}
				<LandingHero view={view} />

				{/* Features Grid */}
				<LandingFeatures />

				{/* Source-backed proof */}
				<LandingSourceProof view={view} />

				{/* Value Props / Audiences */}
				<LandingAudiences />

				{/* CTA Section */}
				<LandingCta view={view} />

				{/* Footer */}
				<LandingFooter />
			</main>
		</div>
	);
}
