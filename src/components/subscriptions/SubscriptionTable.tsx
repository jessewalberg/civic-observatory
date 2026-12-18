import {
	Table,
	TableBody,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { SubscriptionRow } from "./SubscriptionRow";
import type { SubscriptionsView } from "./useSubscriptionActions";

export function SubscriptionTable({
	view,
	subscriptions,
}: {
	view: SubscriptionsView;
	subscriptions: NonNullable<SubscriptionsView["subscriptions"]>;
}) {
	return (
		<Table>
			<TableHeader>
				<TableRow>
					<TableHead>Municipality</TableHead>
					<TableHead>Filters</TableHead>
					<TableHead>Frequency</TableHead>
					<TableHead>Status</TableHead>
					<TableHead className="text-right">Actions</TableHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{subscriptions.map((subscription) => (
					<SubscriptionRow
						key={subscription._id}
						view={view}
						subscription={subscription}
					/>
				))}
			</TableBody>
		</Table>
	);
}
