export const SEVERITY_STYLES: Record<
	string,
	{
		badge: string;
		border: string;
		icon: string;
	}
> = {
	requeue: {
		badge: "border-emerald-500/40 text-emerald-400 bg-emerald-500/10",
		border: "border-emerald-500/20 bg-emerald-500/5",
		icon: "text-emerald-400",
	},
	investigate: {
		badge: "border-amber-500/40 text-amber-400 bg-amber-500/10",
		border: "border-amber-500/20 bg-amber-500/5",
		icon: "text-amber-400",
	},
	needs_feature: {
		badge: "border-violet-500/40 text-violet-400 bg-violet-500/10",
		border: "border-violet-500/20 bg-violet-500/5",
		icon: "text-violet-400",
	},
};
