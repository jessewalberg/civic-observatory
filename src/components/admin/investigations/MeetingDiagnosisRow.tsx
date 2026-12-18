import { ExternalLink } from "lucide-react";
import { TableCell, TableRow } from "@/components/ui/table";
import type { SEVERITY_STYLES } from "./investigationConstants";
import type { DiagnosisInfo, MeetingRow } from "./investigationTypes";

function InvestigationSteps({ steps }: { steps: string[] }) {
	if (steps.length === 0) return null;
	return (
		<div className="mb-3">
			<p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
				Investigation Steps
			</p>
			<ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
				{steps.map((step) => (
					<li key={step}>{step}</li>
				))}
			</ol>
		</div>
	);
}

function InvestigationLinks({
	links,
}: {
	links: DiagnosisInfo["investigationUrls"];
}) {
	if (links.length === 0) return null;
	return (
		<div className="flex flex-wrap gap-2">
			{links.map((link) => (
				<a
					key={link.url}
					href={link.url}
					target="_blank"
					rel="noopener noreferrer"
					className="inline-flex items-center gap-1 text-xs text-primary hover:underline border border-primary/20 rounded px-2 py-1"
				>
					{link.label}
					<ExternalLink className="h-3 w-3" />
				</a>
			))}
		</div>
	);
}

export function MeetingDiagnosisRow({
	row,
	diag,
	severityStyle,
}: {
	row: MeetingRow;
	diag: DiagnosisInfo;
	severityStyle: (typeof SEVERITY_STYLES)[string];
}) {
	return (
		<TableRow key={`${row.id}-diag`}>
			<TableCell colSpan={6} className="p-0">
				<div
					className={`mx-4 mb-3 rounded-lg border p-4 ${severityStyle.border}`}
				>
					{diag.featureNeeded && (
						<div className="mb-2">
							<span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full border border-violet-500/30 text-violet-300 bg-violet-500/10 uppercase tracking-wider">
								Needs: {diag.featureNeeded}
							</span>
						</div>
					)}
					<p className="text-sm text-foreground mb-3">{diag.description}</p>

					<InvestigationSteps steps={diag.investigationSteps} />

					<InvestigationLinks links={diag.investigationUrls} />

					{row.processingError && (
						<div className="mt-3 text-xs text-red-300 font-mono bg-red-500/5 rounded p-2 border border-red-500/10">
							{row.processingError}
						</div>
					)}
				</div>
			</TableCell>
		</TableRow>
	);
}
