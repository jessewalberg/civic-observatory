import type { getRequestStats } from "./requestFormat";
import { StatCard } from "./requestWidgets";

export function RequestStatGrid({
	stats,
}: {
	stats: ReturnType<typeof getRequestStats>;
}) {
	return (
		<div className="grid grid-cols-2 gap-4 md:grid-cols-5">
			<StatCard label="Total" value={stats.total} />
			<StatCard label="Requested" value={stats.requested} />
			<StatCard label="High" value={stats.high} variant="warning" />
			<StatCard label="Seeded" value={stats.seeded} variant="info" />
			<StatCard label="Active" value={stats.active} variant="success" />
		</div>
	);
}
