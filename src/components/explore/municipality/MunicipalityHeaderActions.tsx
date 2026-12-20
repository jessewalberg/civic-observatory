import { Bell, BellOff, Check, ExternalLink, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { MunicipalityDetailView } from "./useMunicipalityDetailData";

export function MunicipalityHeaderActions({
	view,
	municipality,
}: {
	view: MunicipalityDetailView;
	municipality: NonNullable<MunicipalityDetailView["municipality"]>;
}) {
	const {
		publicAuth,
		isAuthenticated,
		existingSubscription,
		setShowSubscribeModal,
		canSubscribe,
	} = view;
	return (
		<div className="flex items-center gap-2">
			{municipality.websiteUrl && (
				<a
					href={municipality.websiteUrl}
					target="_blank"
					rel="noopener noreferrer"
				>
					<Button variant="outline" size="sm">
						<Globe className="h-4 w-4 mr-2" />
						Website
						<ExternalLink className="h-3 w-3 ml-1" />
					</Button>
				</a>
			)}
			{publicAuth.isLoading ? (
				<Button size="sm" disabled>
					Loading
				</Button>
			) : !isAuthenticated ? (
				// Not logged in - show sign in button
				<a href="/sign-in">
					<Button size="sm">
						<Bell className="h-4 w-4 mr-2" />
						Sign in to Subscribe
					</Button>
				</a>
			) : existingSubscription ? (
				// Already subscribed - show subscribed badge with edit option
				<Button
					size="sm"
					variant="outline"
					onClick={() => setShowSubscribeModal(true)}
					className="border-primary/50 text-primary hover:bg-primary/10"
				>
					<Check className="h-4 w-4 mr-2" />
					Subscribed
				</Button>
			) : canSubscribe ? (
				// Can subscribe - show subscribe button
				<Button size="sm" onClick={() => setShowSubscribeModal(true)}>
					<Bell className="h-4 w-4 mr-2" />
					Subscribe
				</Button>
			) : (
				// At limit - show upgrade prompt
				<a href="/pricing">
					<Button size="sm" variant="outline">
						<BellOff className="h-4 w-4 mr-2" />
						Upgrade for More
					</Button>
				</a>
			)}
		</div>
	);
}
