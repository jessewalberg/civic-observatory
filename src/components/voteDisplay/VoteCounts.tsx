import { cn } from "@/lib/utils";

export function VoteCounts({
	textClass,
	yea,
	nay,
	abstain,
	absent,
}: {
	textClass: string;
	yea: number;
	nay: number;
	abstain: number;
	absent: number;
}) {
	return (
		<div className={cn("flex flex-wrap gap-4", textClass)}>
			<div className="flex items-center gap-1.5">
				<span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
				<span className="text-muted-foreground">Yea:</span>
				<span className="font-medium">{yea}</span>
			</div>
			<div className="flex items-center gap-1.5">
				<span className="h-2.5 w-2.5 rounded-full bg-red-500" />
				<span className="text-muted-foreground">Nay:</span>
				<span className="font-medium">{nay}</span>
			</div>
			{abstain > 0 && (
				<div className="flex items-center gap-1.5">
					<span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
					<span className="text-muted-foreground">Abstain:</span>
					<span className="font-medium">{abstain}</span>
				</div>
			)}
			{absent > 0 && (
				<div className="flex items-center gap-1.5">
					<span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/30" />
					<span className="text-muted-foreground">Absent:</span>
					<span className="font-medium">{absent}</span>
				</div>
			)}
		</div>
	);
}
