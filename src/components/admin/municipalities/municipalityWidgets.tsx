import { Badge } from "@/components/ui/badge";

export function ScrapeStatusBadge({ status }: { status: string }) {
	const variants: Record<
		string,
		"success" | "destructive" | "warning" | "secondary"
	> = {
		success: "success",
		failed: "destructive",
		partial: "warning",
	};
	return (
		<Badge variant={variants[status] ?? "secondary"} className="text-xs w-fit">
			{status}
		</Badge>
	);
}
