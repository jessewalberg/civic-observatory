import { useState } from "react";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import type { Id } from "../../../../server/model";
import type { MeetingRow } from "./investigationTypes";
import { MeetingTableRow } from "./MeetingTableRow";

export function MeetingTable({
	rows,
	onRequeue,
	busyMeetingIds,
}: {
	rows: MeetingRow[];
	onRequeue?: (meetingId: Id<"meetings">) => void | Promise<void>;
	busyMeetingIds?: Set<string>;
}) {
	const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
	const toggleExpand = (id: string) => {
		setExpandedIds((prev) => {
			const next = new Set(prev);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});
	};
	return (
		<div className="max-h-[600px] overflow-auto">
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead className="w-8" />
						<TableHead>Meeting</TableHead>
						<TableHead>Status</TableHead>
						<TableHead>Date</TableHead>
						<TableHead>Source</TableHead>
						<TableHead className="text-right">Action</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{rows.length === 0 ? (
						<TableRow>
							<TableCell
								colSpan={6}
								className="text-center text-muted-foreground"
							>
								No rows
							</TableCell>
						</TableRow>
					) : (
						rows.map((row) => (
							<MeetingTableRow
								key={row.id}
								row={row}
								isBusy={busyMeetingIds?.has(row.id) === true}
								isExpanded={expandedIds.has(row.id)}
								onToggleExpand={toggleExpand}
								onRequeue={onRequeue}
							/>
						))
					)}
				</TableBody>
			</Table>
		</div>
	);
}
