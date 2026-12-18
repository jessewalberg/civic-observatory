import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { ActivationDerived } from "./activationDerived";

import type { ActivationView } from "./useActivationHandlers";

export function ActivationPreviewCard({
	view,
	derived,
}: {
	view: ActivationView;
	derived: ActivationDerived;
}) {
	const {
		selectedMunicipality,
		selectedTopics,
		selectedMeetingTypes,
		setIsSubscriptionModalOpen,
		existingSubscription,
	} = view;
	const {
		limitState,
		activationPreview,
		isCheckingSelectedSubscription,
		canOpenSubscriptionModal,
	} = derived;
	return (
		<Card className="p-5">
			<div className="flex items-start gap-3">
				<div className="rounded-full bg-primary/10 p-2">
					<Sparkles className="h-5 w-5 text-primary" />
				</div>
				<div>
					<h2 className="font-display text-lg font-semibold text-foreground">
						{limitState.title}
					</h2>
					<p className="mt-1 text-sm text-muted-foreground">
						{limitState.description}
					</p>
				</div>
			</div>
			<div className="mt-5 rounded-md border border-border p-3">
				<p className="text-xs font-medium uppercase text-muted-foreground">
					Selected
				</p>
				<p className="mt-1 font-medium text-foreground">
					{selectedMunicipality
						? `${selectedMunicipality.name}, ${selectedMunicipality.state}`
						: "No municipality selected"}
				</p>
				<p className="mt-2 text-sm text-muted-foreground">
					{selectedTopics.length > 0
						? `${selectedTopics.length} topic filters`
						: "All topics"}{" "}
					|{" "}
					{selectedMeetingTypes.length > 0
						? `${selectedMeetingTypes.length} meeting type filters`
						: "All meeting types"}
				</p>
				{activationPreview && (
					<div className="mt-4 rounded-md bg-muted/40 p-3">
						<p className="text-sm font-medium text-foreground">
							{activationPreview.title}
						</p>
						<p className="mt-1 text-sm text-muted-foreground">
							{activationPreview.body}
						</p>
						<p className="mt-2 text-xs text-muted-foreground">
							{activationPreview.delivery}
						</p>
					</div>
				)}
			</div>
			{selectedMunicipality && isCheckingSelectedSubscription ? (
				<Button className="mt-5 w-full" disabled>
					Checking subscription
				</Button>
			) : selectedMunicipality && canOpenSubscriptionModal ? (
				<Button
					className="mt-5 w-full"
					onClick={() => setIsSubscriptionModalOpen(true)}
				>
					{existingSubscription ? "Edit subscription" : "Preview and subscribe"}
					<ArrowRight className="h-4 w-4" />
				</Button>
			) : selectedMunicipality ? (
				<Button asChild className="mt-5 w-full">
					<a href="/pricing">Upgrade to Pro</a>
				</Button>
			) : (
				<Button className="mt-5 w-full" disabled>
					Choose municipality
				</Button>
			)}
		</Card>
	);
}
