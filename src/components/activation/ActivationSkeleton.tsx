export function ActivationSkeleton() {
	return (
		<div className="min-h-screen bg-background">
			<div className="container mx-auto max-w-6xl px-4 py-8 pt-24">
				<div className="space-y-6">
					<div className="h-28 animate-pulse rounded-lg bg-muted" />
					<div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
						<div className="space-y-6">
							<div className="h-16 animate-pulse rounded-lg bg-muted" />
							<div className="h-96 animate-pulse rounded-lg bg-muted" />
						</div>
						<div className="h-72 animate-pulse rounded-lg bg-muted" />
					</div>
				</div>
			</div>
		</div>
	);
}
