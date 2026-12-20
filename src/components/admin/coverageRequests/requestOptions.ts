import type {
	CoverageRequestPriority,
	CoverageRequestStatus,
} from "./requestTypes";

export const STATUS_OPTIONS: Array<{
	value: CoverageRequestStatus | "all";
	label: string;
}> = [
	{ value: "all", label: "All statuses" },
	{ value: "requested", label: "Requested" },
	{ value: "discovered", label: "Discovered" },
	{ value: "probed", label: "Probed" },
	{ value: "active", label: "Active" },
	{ value: "rejected", label: "Rejected" },
];

export const PRIORITY_OPTIONS: Array<{
	value: CoverageRequestPriority | "all";
	label: string;
}> = [
	{ value: "all", label: "All priorities" },
	{ value: "high", label: "High" },
	{ value: "medium", label: "Medium" },
	{ value: "low", label: "Low" },
];
