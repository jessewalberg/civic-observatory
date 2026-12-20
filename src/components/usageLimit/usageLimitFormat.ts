export function formatResetTime(timestamp: number): string {
	const date = new Date(timestamp);
	const now = new Date();
	const diffMs = timestamp - now.getTime();
	const diffHours = Math.ceil(diffMs / (1000 * 60 * 60));
	const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
	if (diffHours < 24) {
		return `in ${diffHours} hour${diffHours !== 1 ? "s" : ""}`;
	}
	if (diffDays < 7) {
		return `in ${diffDays} day${diffDays !== 1 ? "s" : ""}`;
	}
	return `on ${date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
}
