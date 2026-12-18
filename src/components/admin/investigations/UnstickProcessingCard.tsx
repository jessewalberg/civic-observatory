import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatDateTime } from "./investigationFormat";

import type { InvestigationsView } from "./useInvestigationUnstickAction";

export function UnstickProcessingCard({ view }: { view: InvestigationsView }) {
	const { actionState, audit } = view;
	return (
		<Card className="p-4 mb-6">
			<div className="flex items-start justify-between gap-3">
				<div className="flex items-start gap-2">
					{actionState.type === "running" ? (
						<Loader2 className="h-4 w-4 mt-0.5 animate-spin text-primary" />
					) : actionState.type === "success" ? (
						<CheckCircle2 className="h-4 w-4 mt-0.5 text-emerald-500" />
					) : (
						<XCircle className="h-4 w-4 mt-0.5 text-red-400" />
					)}
					<div>
						<div className="text-sm font-medium text-foreground">
							{actionState.type === "running"
								? "Requeue in progress"
								: actionState.type === "success"
									? "Last action succeeded"
									: "Last action failed"}
						</div>
						<div className="text-sm text-muted-foreground">
							{actionState.message}
						</div>
					</div>
				</div>
				<div className="text-xs text-muted-foreground">
					{formatDateTime(actionState.timestamp)}
				</div>
			</div>
			{audit && (
				<div className="mt-3 grid grid-cols-2 md:grid-cols-5 gap-2 text-xs">
					<Badge variant="outline">Pending: {audit.statuses.pending}</Badge>
					<Badge variant="outline">
						Processing: {audit.statuses.processing} (active{" "}
						{audit.statuses.activeProcessing})
					</Badge>
					<Badge variant="outline">
						Summarized: {audit.statuses.summarized}
					</Badge>
					<Badge variant="outline">Failed: {audit.statuses.failed}</Badge>
					<Badge variant="outline">Skipped: {audit.statuses.skipped}</Badge>
				</div>
			)}
		</Card>
	);
}
