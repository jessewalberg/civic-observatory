export function ProBenefits() {
	return (
		<div className="mt-8 pt-6 border-t border-border">
			<h3 className="text-sm font-medium text-foreground mb-3 text-center">
				Pro Plan Benefits
			</h3>
			<ul className="space-y-2 text-sm text-muted-foreground">
				<li className="flex items-center gap-2">
					<span className="h-1.5 w-1.5 rounded-full bg-primary" />
					Unlimited summary views
				</li>
				<li className="flex items-center gap-2">
					<span className="h-1.5 w-1.5 rounded-full bg-primary" />
					20 meeting uploads per month
				</li>
				<li className="flex items-center gap-2">
					<span className="h-1.5 w-1.5 rounded-full bg-primary" />
					Immediate email alerts
				</li>
				<li className="flex items-center gap-2">
					<span className="h-1.5 w-1.5 rounded-full bg-primary" />
					Unlimited subscriptions
				</li>
				<li className="flex items-center gap-2">
					<span className="h-1.5 w-1.5 rounded-full bg-primary" />
					API access
				</li>
			</ul>
		</div>
	);
}
