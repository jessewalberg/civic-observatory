import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from "./requestOptions";
import type {
	CoverageRequestPriority,
	CoverageRequestStatus,
} from "./requestTypes";
import type { CoverageRequestsView } from "./useCoverageRequestActions";

export function RequestFilters({ view }: { view: CoverageRequestsView }) {
	const { statusFilter, setStatusFilter, priorityFilter, setPriorityFilter } =
		view;
	return (
		<div className="flex flex-col gap-2 sm:flex-row">
			<Select
				value={statusFilter}
				onValueChange={(value) =>
					setStatusFilter(value as CoverageRequestStatus | "all")
				}
			>
				<SelectTrigger className="w-full sm:w-[180px]">
					<SelectValue />
				</SelectTrigger>
				<SelectContent>
					{STATUS_OPTIONS.map((option) => (
						<SelectItem key={option.value} value={option.value}>
							{option.label}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
			<Select
				value={priorityFilter}
				onValueChange={(value) =>
					setPriorityFilter(value as CoverageRequestPriority | "all")
				}
			>
				<SelectTrigger className="w-full sm:w-[180px]">
					<SelectValue />
				</SelectTrigger>
				<SelectContent>
					{PRIORITY_OPTIONS.map((option) => (
						<SelectItem key={option.value} value={option.value}>
							{option.label}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</div>
	);
}
