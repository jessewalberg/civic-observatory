import { ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { CoverageRequest } from "./requestTypes";

export function SourceLinks({ request }: { request: CoverageRequest }) {
	const links = [
		request.websiteUrl ? { label: "Website", href: request.websiteUrl } : null,
		request.meetingsPageUrl
			? { label: "Meetings", href: request.meetingsPageUrl }
			: null,
	].filter(Boolean) as Array<{
		label: string;
		href: string;
	}>;
	if (links.length === 0) {
		return <span className="text-muted-foreground">None</span>;
	}
	return (
		<div className="flex flex-col gap-1">
			{links.map((link) => (
				<a
					key={link.href}
					href={link.href}
					target="_blank"
					rel="noreferrer"
					className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
				>
					{link.label}
					<ArrowUpRight className="h-3 w-3" />
				</a>
			))}
		</div>
	);
}

export function NotificationBadge({ request }: { request: CoverageRequest }) {
	if (!request.notificationStatus) {
		return <Badge variant="outline">Not queued</Badge>;
	}
	const variant = {
		queued: "info",
		sent: "success",
		failed: "destructive",
		skipped: "secondary",
	}[request.notificationStatus] as
		| "info"
		| "success"
		| "destructive"
		| "secondary";
	return (
		<div className="flex flex-col gap-1">
			<Badge variant={variant} className="capitalize">
				{request.notificationStatus}
			</Badge>
			{request.notificationError && (
				<span className="max-w-[180px] whitespace-normal text-xs text-muted-foreground">
					{request.notificationError}
				</span>
			)}
		</div>
	);
}

export function StatCard({
	label,
	value,
	variant = "default",
}: {
	label: string;
	value: number;
	variant?: "default" | "success" | "warning" | "info";
}) {
	return (
		<Card className="p-4">
			<p className="text-xs font-medium uppercase text-muted-foreground">
				{label}
			</p>
			<p
				className={cn(
					"mt-2 text-2xl font-bold text-foreground",
					variant === "success" && "text-emerald-400",
					variant === "warning" && "text-amber-400",
					variant === "info" && "text-blue-400",
				)}
			>
				{value}
			</p>
		</Card>
	);
}
