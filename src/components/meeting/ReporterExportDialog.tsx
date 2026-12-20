import { Check, Copy, Download } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { copyTextToClipboard } from "@/lib/clipboard";
import {
	buildReporterCsv,
	buildReporterExportFilename,
	buildReporterMarkdown,
} from "@/lib/reporterExport";
import type { MeetingData } from "./meetingModel";

type ExportFormat = "markdown" | "csv";

function useReporterExport(meeting: MeetingData) {
	const [format, setFormat] = useState<ExportFormat>("markdown");
	const [copied, setCopied] = useState(false);
	const resetCopiedTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
	const exportText = useMemo(
		() =>
			format === "markdown"
				? buildReporterMarkdown(meeting)
				: buildReporterCsv(meeting),
		[format, meeting],
	);
	const extension = format === "markdown" ? "md" : "csv";
	useEffect(() => {
		return () => {
			if (resetCopiedTimeout.current) {
				clearTimeout(resetCopiedTimeout.current);
			}
		};
	}, []);
	const copyExport = async () => {
		await copyTextToClipboard(exportText);
		if (resetCopiedTimeout.current) {
			clearTimeout(resetCopiedTimeout.current);
		}
		setCopied(true);
		resetCopiedTimeout.current = setTimeout(() => {
			setCopied(false);
			resetCopiedTimeout.current = null;
		}, 2000);
	};
	const downloadExport = () => {
		const blob = new Blob([exportText], {
			type: format === "markdown" ? "text/markdown" : "text/csv",
		});
		const url = URL.createObjectURL(blob);
		const link = document.createElement("a");
		link.href = url;
		link.download = buildReporterExportFilename(meeting, extension);
		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);
		setTimeout(() => URL.revokeObjectURL(url), 1000);
	};
	return { format, setFormat, copied, exportText, copyExport, downloadExport };
}

function ExportFormatToggle({
	format,
	onChange,
}: {
	format: ExportFormat;
	onChange: (format: ExportFormat) => void;
}) {
	return (
		<fieldset className="inline-flex rounded-md border border-border p-1">
			<legend className="sr-only">Export format</legend>
			<Button
				type="button"
				size="sm"
				variant={format === "markdown" ? "secondary" : "ghost"}
				aria-pressed={format === "markdown"}
				onClick={() => onChange("markdown")}
			>
				Markdown
			</Button>
			<Button
				type="button"
				size="sm"
				variant={format === "csv" ? "secondary" : "ghost"}
				aria-pressed={format === "csv"}
				onClick={() => onChange("csv")}
			>
				CSV
			</Button>
		</fieldset>
	);
}

function ExportActions({
	copied,
	onCopy,
	onDownload,
}: {
	copied: boolean;
	onCopy: () => void;
	onDownload: () => void;
}) {
	return (
		<div className="flex items-center gap-2">
			<Button type="button" variant="outline" size="sm" onClick={onCopy}>
				{copied ? (
					<Check className="h-4 w-4 mr-2" />
				) : (
					<Copy className="h-4 w-4 mr-2" />
				)}
				{copied ? "Copied" : "Copy"}
			</Button>
			<Button type="button" variant="outline" size="sm" onClick={onDownload}>
				<Download className="h-4 w-4 mr-2" />
				Download
			</Button>
		</div>
	);
}

export function ReporterExportDialog({
	meeting,
	open,
	onOpenChange,
}: {
	meeting: MeetingData;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const { format, setFormat, copied, exportText, copyExport, downloadExport } =
		useReporterExport(meeting);
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-3xl">
				<DialogHeader>
					<DialogTitle>Reporter export</DialogTitle>
					<DialogDescription>
						Source-backed meeting summary output for reporting workflows.
					</DialogDescription>
				</DialogHeader>
				<div className="space-y-4">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<ExportFormatToggle format={format} onChange={setFormat} />
						<ExportActions
							copied={copied}
							onCopy={copyExport}
							onDownload={downloadExport}
						/>
					</div>
					<Textarea
						readOnly
						value={exportText}
						className="min-h-[420px] resize-y font-mono text-xs leading-5"
						aria-label="Reporter export output"
					/>
				</div>
			</DialogContent>
		</Dialog>
	);
}
