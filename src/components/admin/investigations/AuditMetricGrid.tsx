import { MetricCard } from "./investigationWidgets";

import type { InvestigationsView } from "./useInvestigationUnstickAction";

export function AuditMetricGrid({ view }: { view: InvestigationsView }) {
	const { audit } = view;
	if (!audit) return null;
	return (
		<div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4 mb-6">
			<MetricCard label="Meetings" value={audit.totals.meetings} />
			<MetricCard label="Summaries" value={audit.totals.summaries} />
			<MetricCard label="Summary %" value={`${audit.coverage.summaryPct}%`} />
			<MetricCard
				label="Raw Content %"
				value={`${audit.coverage.rawContentPct}%`}
			/>
			<MetricCard label="Failed" value={audit.statuses.failed} />
			<MetricCard label="Skipped" value={audit.statuses.skipped} />
			<MetricCard
				label="Doc-like URL"
				value={audit.totals.documentLikeSource}
			/>
			<MetricCard
				label="Listing URL"
				value={audit.totals.sourceEqualsMeetingsPage}
			/>
		</div>
	);
}
