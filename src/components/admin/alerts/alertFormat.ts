export function formatTimestamp(timestamp?: number): string {
	if (!timestamp) return "-";
	return new Date(timestamp).toLocaleString(undefined, {
		dateStyle: "medium",
		timeStyle: "short",
	});
}

export function formatRelativeTime(timestamp?: number): string {
	if (!timestamp) return "-";
	const diff = timestamp - Date.now();
	const abs = Math.abs(diff);
	const suffix = diff >= 0 ? "from now" : "ago";
	if (abs < 60000) return "now";
	if (abs < 3600000) return `${Math.floor(abs / 60000)}m ${suffix}`;
	if (abs < 86400000) return `${Math.floor(abs / 3600000)}h ${suffix}`;
	return `${Math.floor(abs / 86400000)}d ${suffix}`;
}

export function truncateMiddle(value: string, maxLength: number): string {
	if (value.length <= maxLength) return value;
	const keep = Math.max(Math.floor((maxLength - 3) / 2), 1);
	return `${value.slice(0, keep)}...${value.slice(-keep)}`;
}
