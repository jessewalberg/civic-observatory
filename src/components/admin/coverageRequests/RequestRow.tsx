import { Badge } from "@/components/ui/badge";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { TableCell, TableRow } from "@/components/ui/table";
import { RequestActionsCell } from "./RequestActionsCell";
import { formatDate } from "./requestFormat";
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from "./requestOptions";
import type {
	CoverageRequestPriority,
	CoverageRequestStatus,
} from "./requestTypes";
import { NotificationBadge, SourceLinks } from "./requestWidgets";
import type { CoverageRequestsView } from "./useCoverageRequestActions";

export function RequestRow({
	view,
	request,
}: {
	view: CoverageRequestsView;
	request: NonNullable<CoverageRequestsView["requests"]>[number];
}) {
	const { updatingIds, handleStatusChange, handlePriorityChange } = view;
	const isUpdating = updatingIds.has(request._id);
	return (
		<TableRow>
			<TableCell className="min-w-[190px]">
				<div className="font-medium text-foreground">
					{request.municipalityName}
				</div>
				<div className="text-xs text-muted-foreground">
					{request.state} · {formatDate(request.createdAt)}
				</div>
			</TableCell>
			<TableCell>{request.requesterEmail}</TableCell>
			<TableCell className="max-w-[240px] whitespace-normal">
				{request.topicInterests.length > 0 ? (
					<div className="flex flex-wrap gap-1">
						{request.topicInterests.map((topic) => (
							<Badge key={topic} variant="outline" className="text-[11px]">
								{topic}
							</Badge>
						))}
					</div>
				) : (
					<span className="text-muted-foreground">Any</span>
				)}
			</TableCell>
			<TableCell>
				<Select
					value={request.status}
					onValueChange={(value) =>
						handleStatusChange(request, value as CoverageRequestStatus)
					}
					disabled={isUpdating}
				>
					<SelectTrigger className="w-[150px]">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{STATUS_OPTIONS.filter((option) => option.value !== "all").map(
							(option) => (
								<SelectItem key={option.value} value={option.value}>
									{option.label}
								</SelectItem>
							),
						)}
					</SelectContent>
				</Select>
			</TableCell>
			<TableCell>
				<Select
					value={request.priority}
					onValueChange={(value) =>
						handlePriorityChange(request, value as CoverageRequestPriority)
					}
					disabled={isUpdating}
				>
					<SelectTrigger className="w-[120px]">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{PRIORITY_OPTIONS.filter((option) => option.value !== "all").map(
							(option) => (
								<SelectItem key={option.value} value={option.value}>
									{option.label}
								</SelectItem>
							),
						)}
					</SelectContent>
				</Select>
			</TableCell>
			<TableCell>
				<SourceLinks request={request} />
			</TableCell>
			<TableCell>
				<NotificationBadge request={request} />
			</TableCell>
			<RequestActionsCell
				view={view}
				request={request}
				isUpdating={isUpdating}
			/>
		</TableRow>
	);
}
