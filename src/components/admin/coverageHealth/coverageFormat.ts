import type { CoverageDashboardRow } from "@/lib/coverageDashboard";

export function platformLabel(
	platform: CoverageDashboardRow["municipality"]["platform"],
) {
	const labels: Record<
		CoverageDashboardRow["municipality"]["platform"],
		string
	> = {
		granicus: "Granicus",
		civicplus: "CivicPlus",
		generic: "Generic",
		manual: "Manual",
	};
	return labels[platform];
}

export function formatLatestScrape(row: CoverageDashboardRow) {
	const latest = row.health.latestScrape;
	if (!latest) return formatFreshness(row);
	const parts = [
		latest.status,
		`${latest.meetingsFound} found`,
		`${latest.meetingsCreated} created`,
		`${latest.meetingsSkipped} skipped`,
	];
	if (latest.meetingsFailed > 0) {
		parts.push(`${latest.meetingsFailed} failed`);
	}
	return parts.join(" · ");
}

export function formatFreshness(row: CoverageDashboardRow) {
	if (!row.health.freshness.lastScrapedAt) return "never scraped";
	if (row.health.freshness.isStale) return "past freshness window";
	return `every ${row.health.freshness.frequencyHours}h`;
}

export function formatRelativeTime(timestamp: number | null) {
	if (!timestamp) return "Never";
	const diff = Math.max(0, Date.now() - timestamp);
	if (diff < 60000) return "just now";
	if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
	if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
	return `${Math.floor(diff / 86400000)}d ago`;
}

export function formatDateTime(timestamp: number | null) {
	if (!timestamp) return "No summary";
	return new Date(timestamp).toLocaleString();
}

export function formatPercent(value: number | null) {
	if (value === null) return "No jobs";
	return `${Math.round(value * 100)}%`;
}
