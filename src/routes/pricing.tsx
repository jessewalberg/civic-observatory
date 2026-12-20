import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { CurrentUsage } from "@/components/pricing/CurrentUsage";
import { EnterpriseCta } from "@/components/pricing/EnterpriseCta";
import { FeatureComparisonTable } from "@/components/pricing/FeatureComparisonTable";
import { PlansGrid } from "@/components/pricing/PlansGrid";
import { PricingBanners } from "@/components/pricing/PricingBanners";
import { PricingFaq } from "@/components/pricing/PricingFaq";
import { PricingHeader } from "@/components/pricing/PricingHeader";
import { usePublicAuthState } from "@/lib/publicAuth";
import { canonicalLink, generatePricingJsonLd } from "@/lib/seo";

export const Route = createFileRoute("/pricing")({
	validateSearch: (search: Record<string, unknown>) => {
		const parsedSearch: {
			success?: true;
			canceled?: true;
		} = {};
		if (search.success === "true") {
			parsedSearch.success = true;
		}
		if (search.canceled === "true") {
			parsedSearch.canceled = true;
		}
		return parsedSearch;
	},
	head: () => {
		const description =
			"Choose the plan that fits your needs. Free tier includes 50 daily summaries. Pro plan at $15/month for unlimited access and real-time alerts.";
		return {
			meta: [
				{ title: "Pricing | Civic Observatory" },
				{ name: "description", content: description },
				{ property: "og:title", content: "Pricing | Civic Observatory" },
				{ property: "og:description", content: description },
				{ property: "og:type", content: "website" },
				{ name: "twitter:card", content: "summary" },
				{ name: "twitter:title", content: "Pricing | Civic Observatory" },
				{ name: "twitter:description", content: description },
			],
			scripts: [
				{
					type: "application/ld+json",
					children: JSON.stringify(generatePricingJsonLd({ description })),
				},
			],
			links: [canonicalLink("/pricing")],
		};
	},
	component: PricingPage,
});

function PricingPage() {
	const { isAuthenticated } = usePublicAuthState();
	const { success = false, canceled = false } = Route.useSearch();
	return (
		<div className="min-h-screen bg-background">
			<div className="container mx-auto px-4 py-8 max-w-5xl pt-24">
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.4 }}
				>
					{/* Success/Canceled Banners */}
					{/* Success/Canceled Banners */}
					<PricingBanners success={success} canceled={canceled} />

					{/* Header */}
					<PricingHeader />

					{/* Current Usage (if logged in) */}
					{isAuthenticated && <CurrentUsage />}

					{/* Plans */}
					<PlansGrid isAuthenticated={isAuthenticated} />

					{/* Enterprise CTA */}
					<EnterpriseCta />

					{/* Feature Comparison Table */}
					<FeatureComparisonTable />

					{/* FAQ */}
					<PricingFaq />
				</motion.div>
			</div>
		</div>
	);
}
