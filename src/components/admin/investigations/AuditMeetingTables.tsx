import { AlertTriangle, RefreshCw } from "lucide-react";
import { Card } from "@/components/ui/card";
import { MeetingTable } from "./MeetingTable";

import type { InvestigationsView } from "./useInvestigationUnstickAction";

export function AuditMeetingTables({ view }: { view: InvestigationsView }) {
	const { audit, handleRequeueSingle, busyMeetingIds } = view;
	if (!audit) return null;
	return (
		<div className="grid lg:grid-cols-2 gap-6">
			<Card>
				<div className="p-4 border-b border-border">
					<div className="flex items-center gap-2">
						<RefreshCw className="h-4 w-4 text-primary" />
						<h3 className="font-semibold text-foreground">
							Requeue Candidates
						</h3>
					</div>
					<p className="text-xs text-muted-foreground mt-1">
						Failed/skipped/stale-processing meetings that have a likely
						processable source.
					</p>
				</div>
				<MeetingTable
					rows={audit.samples.requeueCandidates}
					onRequeue={handleRequeueSingle}
					busyMeetingIds={busyMeetingIds}
				/>
			</Card>

			<Card>
				<div className="p-4 border-b border-border">
					<div className="flex items-center gap-2">
						<AlertTriangle className="h-4 w-4 text-amber-400" />
						<h3 className="font-semibold text-foreground">
							Listing URL Records
						</h3>
					</div>
					<p className="text-xs text-muted-foreground mt-1">
						Meetings whose source URL equals the municipality listing page.
					</p>
				</div>
				<MeetingTable rows={audit.samples.sourceEqualsMeetingsPage} />
			</Card>
		</div>
	);
}
