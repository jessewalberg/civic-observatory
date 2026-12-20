import { CheckCircle2, Loader2, Send } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableCell } from "@/components/ui/table";
import type { CoverageRequestsView } from "./useCoverageRequestActions";

export function RequestActionsCell({
	view,
	request,
	isUpdating,
}: {
	view: CoverageRequestsView;
	request: NonNullable<CoverageRequestsView["requests"]>[number];
	isUpdating: boolean;
}) {
	const { handleSeed } = view;
	return (
		<TableCell className="text-right">
			<div className="flex justify-end gap-2">
				{request.seededMunicipalityId ? (
					<Badge variant="success" className="gap-1">
						<CheckCircle2 className="h-3 w-3" />
						Seeded
					</Badge>
				) : (
					<Button
						type="button"
						size="sm"
						variant="outline"
						onClick={() => handleSeed(request)}
						disabled={isUpdating}
					>
						{isUpdating ? (
							<Loader2 className="h-4 w-4 animate-spin" />
						) : (
							<Send className="h-4 w-4" />
						)}
						Seed
					</Button>
				)}
			</div>
		</TableCell>
	);
}
