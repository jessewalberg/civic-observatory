export const plans = [
	{
		name: "Free",
		price: "$0",
		period: "forever",
		description: "Perfect for staying informed about your local community.",
		features: [
			"50 summary views per day",
			"3 meeting uploads per month",
			"10 municipalities to follow",
			"5 alert subscriptions",
			"Daily email digests",
		],
		cta: "Get Started",
		highlighted: false,
	},
	{
		name: "Pro",
		price: "$15",
		period: "per month",
		description:
			"For power users who need unlimited access and real-time alerts.",
		features: [
			"Unlimited summary views",
			"20 meeting uploads per month",
			"Unlimited municipalities",
			"Unlimited subscriptions",
			"Immediate email alerts",
			"API access",
			"Priority support",
		],
		cta: "Upgrade to Pro",
		highlighted: true,
	},
];

export const featureComparison = [
	{ feature: "Summary Views", free: "50/day", pro: "Unlimited" },
	{ feature: "Meeting Uploads", free: "3/month", pro: "20/month" },
	{ feature: "Municipalities to Follow", free: "10", pro: "Unlimited" },
	{ feature: "Alert Subscriptions", free: "5", pro: "Unlimited" },
	{ feature: "Email Alerts", free: "Daily Digest", pro: "Immediate" },
	{ feature: "API Access", free: false, pro: true },
	{ feature: "Priority Support", free: false, pro: true },
	{ feature: "Custom Integrations", free: false, pro: false, enterprise: true },
];

export type PlanDefinition = (typeof plans)[0];
