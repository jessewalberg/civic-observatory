import { AlertCircle, ExternalLink, FileText, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getMeetingSourceTrust } from "@/lib/meetingTrust";
import { cn } from "@/lib/utils";
import type { MeetingData } from "./meetingModel";

const trustTone = {
	"source-backed": {
		className: "border-emerald-500/20 bg-emerald-500/5",
		iconClassName: "bg-emerald-500/10 text-emerald-500",
	},
	"source-linked": {
		className: "border-amber-500/20 bg-amber-500/5",
		iconClassName: "bg-amber-500/10 text-amber-500",
	},
	"missing-source": {
		className: "border-amber-500/20 bg-amber-500/5",
		iconClassName: "bg-amber-500/10 text-amber-500",
	},
	failed: {
		className: "border-red-500/20 bg-red-500/5",
		iconClassName: "bg-red-500/10 text-red-500",
	},
} as const;

export function SummaryTrustPanel({ meeting }: { meeting: MeetingData }) {
	const trust = getMeetingSourceTrust(meeting);
	const tone = trustTone[trust.state];
	return (
		<Card className={cn("mb-8 border p-4", tone.className)}>
			<div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
				<div className="flex gap-3">
					<div className={cn("mt-0.5 rounded-full p-2", tone.iconClassName)}>
						{trust.state === "source-backed" ? (
							<ShieldCheck className="h-4 w-4" />
						) : (
							<AlertCircle className="h-4 w-4" />
						)}
					</div>
					<div className="space-y-2">
						<div>
							<h2 className="font-display text-base font-semibold text-foreground">
								{trust.label}
							</h2>
							<p className="text-sm text-muted-foreground">
								{trust.description}
							</p>
						</div>
						<div className="flex flex-wrap gap-2">
							{trust.sourceTypeLabel && (
								<Badge variant="outline">{trust.sourceTypeLabel}</Badge>
							)}
							<Badge variant={trust.hasContentHash ? "secondary" : "outline"}>
								{trust.hasContentHash
									? "Source hash recorded"
									: "No source hash"}
							</Badge>
						</div>
						{trust.error && (
							<p className="text-xs text-red-400">{trust.error}</p>
						)}
					</div>
				</div>

				{trust.sourceUrl ? (
					<a
						href={trust.sourceUrl}
						target="_blank"
						rel="noopener noreferrer"
						className="shrink-0"
					>
						<Button variant="outline" size="sm">
							<ExternalLink className="mr-2 h-4 w-4" />
							Open source
						</Button>
					</a>
				) : (
					<Button variant="outline" size="sm" disabled className="shrink-0">
						<FileText className="mr-2 h-4 w-4" />
						Source missing
					</Button>
				)}
			</div>
		</Card>
	);
}
