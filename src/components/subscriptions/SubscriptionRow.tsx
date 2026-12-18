import { Mail, MailX } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { TableCell, TableRow } from "@/components/ui/table";
import { municipalityPath } from "@/lib/publicUrls";
import { SubscriptionRowActions } from "./SubscriptionRowActions";
import { SubscriptionTopicsCell } from "./SubscriptionTopicsCell";
import type { SubscriptionsView } from "./useSubscriptionActions";

export function SubscriptionRow({
	view,
	subscription,
}: {
	view: SubscriptionsView;
	subscription: NonNullable<SubscriptionsView["subscriptions"]>[number];
}) {
	return (
		<TableRow>
			<TableCell>
				<div className="flex flex-col">
					<a
						href={
							subscription.municipality
								? municipalityPath(subscription.municipality)
								: `/explore/${subscription.municipalityId}`
						}
						className="font-medium text-foreground hover:text-primary"
					>
						{subscription.municipality?.name ?? "Unknown"}
					</a>
					<span className="text-xs text-muted-foreground">
						{subscription.municipality?.state}
					</span>
				</div>
			</TableCell>
			<SubscriptionTopicsCell subscription={subscription} />
			<TableCell>
				<Badge
					variant={
						subscription.alertFrequency === "immediate" ? "default" : "outline"
					}
					className="text-xs capitalize"
				>
					{subscription.alertFrequency}
				</Badge>
			</TableCell>
			<TableCell>
				<div className="flex items-center gap-2">
					<Badge
						variant={subscription.isActive ? "success" : "secondary"}
						className="text-xs"
					>
						{subscription.isActive ? "Active" : "Paused"}
					</Badge>
					{subscription.emailEnabled ? (
						<Mail className="h-3 w-3 text-muted-foreground" />
					) : (
						<MailX className="h-3 w-3 text-muted-foreground" />
					)}
				</div>
			</TableCell>
			<SubscriptionRowActions view={view} subscription={subscription} />
		</TableRow>
	);
}
