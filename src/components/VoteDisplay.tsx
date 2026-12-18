import { VoteBar } from "@/components/voteDisplay/VoteBar";
import { VoteCounts } from "@/components/voteDisplay/VoteCounts";
import { cn } from "@/lib/utils";

interface VoteDisplayProps {
	yea: number;
	nay: number;
	abstain?: number;
	absent?: number;
	showLabels?: boolean;
	showCounts?: boolean;
	size?: "sm" | "md" | "lg";
	className?: string;
}
export function VoteDisplay({
	yea,
	nay,
	abstain = 0,
	absent = 0,
	showLabels = true,
	showCounts = true,
	size = "md",
	className,
}: VoteDisplayProps) {
	const total = yea + nay + abstain + absent;
	if (total === 0) return null;
	const yeaPercent = (yea / total) * 100;
	const nayPercent = (nay / total) * 100;
	const abstainPercent = (abstain / total) * 100;
	const absentPercent = (absent / total) * 100;
	const passed = yea > nay;
	const heightClass = {
		sm: "h-1.5",
		md: "h-2.5",
		lg: "h-4",
	}[size];
	const textClass = {
		sm: "text-xs",
		md: "text-sm",
		lg: "text-base",
	}[size];
	return (
		<div className={cn("space-y-2", className)}>
			{showLabels && (
				<div className={cn("flex items-center justify-between", textClass)}>
					<span className="font-medium text-muted-foreground">Vote Result</span>
					<span
						className={cn(
							"font-semibold",
							passed ? "text-emerald-500" : "text-red-500",
						)}
					>
						{passed ? "Passed" : "Failed"}
					</span>
				</div>
			)}

			{/* Vote bar */}
			<VoteBar
				heightClass={heightClass}
				counts={{ yea, nay, abstain, absent }}
				percents={{ yeaPercent, nayPercent, abstainPercent, absentPercent }}
			/>

			{/* Vote counts */}
			{showCounts && (
				<VoteCounts
					textClass={textClass}
					yea={yea}
					nay={nay}
					abstain={abstain}
					absent={absent}
				/>
			)}
		</div>
	);
}
interface CompactVoteDisplayProps {
	yea: number;
	nay: number;
	className?: string;
}
export function CompactVoteDisplay({
	yea,
	nay,
	className,
}: CompactVoteDisplayProps) {
	const passed = yea > nay;
	return (
		<div
			className={cn(
				"inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-medium",
				passed
					? "bg-emerald-500/10 text-emerald-500"
					: "bg-red-500/10 text-red-500",
				className,
			)}
		>
			<span>{passed ? "Passed" : "Failed"}</span>
			<span className="text-muted-foreground">
				{yea}-{nay}
			</span>
		</div>
	);
}
