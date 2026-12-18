import { Eye, EyeOff, PauseCircle } from "lucide-react";
import { CoverageReliabilityBadge } from "@/components/CoverageReliabilityBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type {
	CoverageDashboardRow,
	CoverageHealthState,
} from "@/lib/coverageDashboard";
import type { CoverageStatus, OnboardingChecklistRow } from "./coverageTypes";

export function HealthBadge({ state }: { state: CoverageHealthState }) {
	const config: Record<
		CoverageHealthState,
		{
			label: string;
			variant: React.ComponentProps<typeof Badge>["variant"];
		}
	> = {
		live: { label: "Live", variant: "success" },
		stale: { label: "Stale", variant: "warning" },
		failing: { label: "Failing", variant: "destructive" },
		unsupported: { label: "Unsupported", variant: "secondary" },
		pending: { label: "Pending", variant: "info" },
		"never-probed": { label: "Never Probed", variant: "outline" },
	};
	return (
		<Badge variant={config[state].variant} className="text-xs">
			{config[state].label}
		</Badge>
	);
}

export function healthStateLabel(state: CoverageHealthState) {
	const labels: Record<CoverageHealthState, string> = {
		live: "Live",
		stale: "Stale",
		failing: "Failing",
		unsupported: "Unsupported",
		pending: "Pending",
		"never-probed": "Never probed",
	};
	return labels[state];
}

export function OnboardingStatusBadge({
	status,
	short = false,
}: {
	status: OnboardingChecklistRow["overallStatus"];
	short?: boolean;
}) {
	const config: Record<
		OnboardingChecklistRow["overallStatus"],
		{
			label: string;
			shortLabel: string;
			variant: React.ComponentProps<typeof Badge>["variant"];
		}
	> = {
		completed: { label: "Completed", shortLabel: "Done", variant: "success" },
		blocked: { label: "Blocked", shortLabel: "Block", variant: "secondary" },
		failed: { label: "Failed", shortLabel: "Fail", variant: "destructive" },
		"next-action": {
			label: "Next Action",
			shortLabel: "Next",
			variant: "warning",
		},
	};
	return (
		<Badge
			variant={config[status].variant}
			className="text-xs whitespace-nowrap"
		>
			{short ? config[status].shortLabel : config[status].label}
		</Badge>
	);
}

export function CoverageStatusBadge({ status }: { status: CoverageStatus }) {
	const config: Record<
		CoverageStatus,
		{
			label: string;
			variant: React.ComponentProps<typeof Badge>["variant"];
		}
	> = {
		published: { label: "Published", variant: "success" },
		unpublished: { label: "Unpublished", variant: "secondary" },
		paused: { label: "Paused", variant: "warning" },
	};
	return (
		<Badge
			variant={config[status].variant}
			className="text-xs whitespace-nowrap"
		>
			{config[status].label}
		</Badge>
	);
}

export function CoverageVisibilityCell({ row }: { row: CoverageDashboardRow }) {
	const badge = row.municipality.coverageBadge;
	return (
		<div className="space-y-1">
			<CoverageStatusBadge status={coverageStatusFor(row.municipality)} />
			{badge && (
				<>
					<CoverageReliabilityBadge badge={badge} showLastChecked />
					<p className="text-xs text-muted-foreground">
						Health detail: {healthStateLabel(row.health.state)}
					</p>
				</>
			)}
		</div>
	);
}

export function CoverageStatusControls({
	status,
	disabled,
	onChange,
}: {
	status: CoverageStatus;
	disabled: boolean;
	onChange: (status: CoverageStatus) => void;
}) {
	const actions: Array<{
		status: CoverageStatus;
		label: string;
		icon: React.ComponentType<{
			className?: string;
		}>;
	}> = [
		{ status: "published", label: "Publish", icon: Eye },
		{ status: "paused", label: "Pause", icon: PauseCircle },
		{ status: "unpublished", label: "Unpublish", icon: EyeOff },
	];
	return (
		<div className="inline-flex items-center justify-end gap-1">
			{actions.map((action) => {
				const Icon = action.icon;
				const isCurrent = action.status === status;
				return (
					<Button
						key={action.status}
						type="button"
						size="sm"
						variant={isCurrent ? "secondary" : "outline"}
						disabled={disabled || isCurrent}
						onClick={() => onChange(action.status)}
						title={action.label}
						className="h-8"
					>
						<Icon className="h-3.5 w-3.5 mr-1.5" />
						{action.label}
					</Button>
				);
			})}
		</div>
	);
}

export function coverageStatusFor(municipality: {
	coverageStatus?: CoverageStatus;
	isActive: boolean;
	isVerified: boolean;
}): CoverageStatus {
	if (municipality.coverageStatus) return municipality.coverageStatus;
	return municipality.isActive && municipality.isVerified
		? "published"
		: "unpublished";
}
