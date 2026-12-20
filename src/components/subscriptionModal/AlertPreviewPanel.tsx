import type { SubscriptionModalView } from "./useSubscriptionActions";

export function AlertPreviewPanel({ view }: { view: SubscriptionModalView }) {
	const { preview } = view;
	return (
		<div className="rounded-md border border-border bg-muted/30 p-3">
			<p className="text-sm font-medium text-foreground">{preview.title}</p>
			<p className="mt-1 text-sm text-muted-foreground">{preview.body}</p>
			<p className="mt-2 text-xs text-muted-foreground">{preview.delivery}</p>
			<p className="mt-2 text-xs text-muted-foreground">
				{preview.agendaNotice}
			</p>
			{preview.proNotice && (
				<p className="mt-2 text-xs font-medium text-primary">
					{preview.proNotice}
				</p>
			)}
		</div>
	);
}
