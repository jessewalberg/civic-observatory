import { ChevronDown, ChevronRight, ExternalLink, Loader2 } from "lucide-react";
import { Fragment } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
import type { Id } from "../../../../server/model";
import { SEVERITY_STYLES } from "./investigationConstants";
import { formatDate } from "./investigationFormat";
import type { DiagnosisInfo, MeetingRow } from "./investigationTypes";
import { MeetingDiagnosisRow } from "./MeetingDiagnosisRow";

type SeverityStyle = (typeof SEVERITY_STYLES)[string];

function ExpandIndicator({
	hasDiagnosis,
	isExpanded,
}: {
	hasDiagnosis: boolean;
	isExpanded: boolean;
}) {
	if (!hasDiagnosis) return null;
	return isExpanded ? (
		<ChevronDown className="h-4 w-4 text-muted-foreground" />
	) : (
		<ChevronRight className="h-4 w-4 text-muted-foreground" />
	);
}

function MeetingTitle({
	row,
	diag,
	severityStyle,
}: {
	row: MeetingRow;
	diag: DiagnosisInfo | null | undefined;
	severityStyle: SeverityStyle | null;
}) {
	return (
		<div className="space-y-1">
			<div className="font-medium text-foreground">{row.title}</div>
			{diag && severityStyle && (
				<span
					className={`inline-block text-[10px] font-medium px-1.5 py-0.5 rounded border ${severityStyle.badge}`}
				>
					{diag.label}
				</span>
			)}
			{row.processingError && !diag && (
				<div className="text-xs text-red-300 line-clamp-2">
					{row.processingError}
				</div>
			)}
		</div>
	);
}

function SourceLink({ sourceUrl }: { sourceUrl: string | null }) {
	if (!sourceUrl) {
		return <span className="text-xs text-muted-foreground">None</span>;
	}
	return (
		<a
			href={sourceUrl}
			target="_blank"
			rel="noopener noreferrer"
			className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
			onClick={(e) => e.stopPropagation()}
		>
			Open
			<ExternalLink className="h-3 w-3" />
		</a>
	);
}

function requeueLabel(row: MeetingRow) {
	if (row.status === "processing" && row.isStaleProcessing) {
		return "Requeue stale";
	}
	if (row.status === "processing") return "Force requeue";
	if (row.status === "pending") return "Queued";
	return "Requeue";
}

function RequeueAction({
	row,
	isBusy,
	onRequeue,
}: {
	row: MeetingRow;
	isBusy: boolean;
	onRequeue?: (meetingId: Id<"meetings">) => void | Promise<void>;
}) {
	if (!onRequeue) {
		return <span className="text-xs text-muted-foreground">-</span>;
	}
	const isInProgress = row.status === "pending";
	return (
		<Button
			size="sm"
			variant="outline"
			onClick={(e) => {
				e.stopPropagation();
				onRequeue(row.id);
			}}
			disabled={isBusy || row.hasSummary || isInProgress}
		>
			{isBusy ? (
				<Loader2 className="h-4 w-4 animate-spin" />
			) : (
				requeueLabel(row)
			)}
		</Button>
	);
}

export function MeetingTableRow({
	row,
	isBusy,
	isExpanded,
	onToggleExpand,
	onRequeue,
}: {
	row: MeetingRow;
	isBusy: boolean;
	isExpanded: boolean;
	onToggleExpand: (id: string) => void;
	onRequeue?: (meetingId: Id<"meetings">) => void | Promise<void>;
}) {
	const diag = row.diagnosis;
	const severityStyle = diag
		? (SEVERITY_STYLES[diag.severity] ?? SEVERITY_STYLES.investigate)
		: null;
	return (
		<Fragment>
			<TableRow
				className={diag ? "cursor-pointer" : ""}
				onClick={() => diag && onToggleExpand(row.id)}
			>
				<TableCell className="w-8 px-2">
					<ExpandIndicator
						hasDiagnosis={Boolean(diag)}
						isExpanded={isExpanded}
					/>
				</TableCell>
				<TableCell>
					<MeetingTitle row={row} diag={diag} severityStyle={severityStyle} />
				</TableCell>
				<TableCell>
					<Badge variant="outline">{row.status}</Badge>
				</TableCell>
				<TableCell className="text-sm text-muted-foreground">
					{formatDate(row.meetingDate)}
				</TableCell>
				<TableCell>
					<SourceLink sourceUrl={row.sourceUrl} />
				</TableCell>
				<TableCell className="text-right">
					<RequeueAction row={row} isBusy={isBusy} onRequeue={onRequeue} />
				</TableCell>
			</TableRow>
			{isExpanded && diag && severityStyle && (
				<MeetingDiagnosisRow
					row={row}
					diag={diag}
					severityStyle={severityStyle}
				/>
			)}
		</Fragment>
	);
}
