import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { RequestRow } from "./RequestRow";
import type { CoverageRequestsView } from "./useCoverageRequestActions";

export function RequestTable({
	view,
	requests,
}: {
	view: CoverageRequestsView;
	requests: NonNullable<CoverageRequestsView["requests"]>;
}) {
	return (
		<Table>
			<TableHeader>
				<TableRow>
					<TableHead>Municipality</TableHead>
					<TableHead>Requester</TableHead>
					<TableHead>Topics</TableHead>
					<TableHead>Status</TableHead>
					<TableHead>Priority</TableHead>
					<TableHead>Source</TableHead>
					<TableHead>Notification</TableHead>
					<TableHead className="text-right">Actions</TableHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{requests.length === 0 ? (
					<TableRow>
						<TableCell
							colSpan={8}
							className="py-10 text-center text-muted-foreground"
						>
							No coverage requests match these filters.
						</TableCell>
					</TableRow>
				) : (
					requests.map((request) => (
						<RequestRow key={request._id} view={view} request={request} />
					))
				)}
			</TableBody>
		</Table>
	);
}
