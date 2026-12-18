export function MeetingCardDate({ date }: { date: Date }) {
	return (
		<div className="flex-shrink-0 text-center min-w-[60px]">
			<div className="text-2xl font-bold text-foreground">{date.getDate()}</div>
			<div className="text-xs text-muted-foreground uppercase">
				{date.toLocaleDateString("en-US", { month: "short" })}
			</div>
			<div className="text-xs text-muted-foreground">{date.getFullYear()}</div>
		</div>
	);
}
