import { cn } from "@/lib/utils";

export function VoteBar({
	heightClass,
	counts,
	percents,
}: {
	heightClass: string;
	counts: { yea: number; nay: number; abstain: number; absent: number };
	percents: {
		yeaPercent: number;
		nayPercent: number;
		abstainPercent: number;
		absentPercent: number;
	};
}) {
	const { yea, nay, abstain, absent } = counts;
	const { yeaPercent, nayPercent, abstainPercent, absentPercent } = percents;
	return (
		<div
			className={cn(
				"flex w-full overflow-hidden rounded-full bg-muted",
				heightClass,
			)}
		>
			{yeaPercent > 0 && (
				<div
					className="bg-emerald-500 transition-all duration-300"
					style={{ width: `${yeaPercent}%` }}
					title={`Yea: ${yea}`}
				/>
			)}
			{nayPercent > 0 && (
				<div
					className="bg-red-500 transition-all duration-300"
					style={{ width: `${nayPercent}%` }}
					title={`Nay: ${nay}`}
				/>
			)}
			{abstainPercent > 0 && (
				<div
					className="bg-amber-500 transition-all duration-300"
					style={{ width: `${abstainPercent}%` }}
					title={`Abstain: ${abstain}`}
				/>
			)}
			{absentPercent > 0 && (
				<div
					className="bg-muted-foreground/30 transition-all duration-300"
					style={{ width: `${absentPercent}%` }}
					title={`Absent: ${absent}`}
				/>
			)}
		</div>
	);
}
