import { Card } from "@/components/ui/card";

import type { UsersView } from "./useUserEditActions";

export function UserStatGrid({ view }: { view: UsersView }) {
	const { stats, filteredUsers } = view;
	return (
		<div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
			<Card className="p-4">
				<p className="text-2xl font-bold text-foreground">
					{stats?.totalUsers ?? 0}
				</p>
				<p className="text-xs text-muted-foreground">Total Users</p>
			</Card>
			<Card className="p-4">
				<p className="text-2xl font-bold text-blue-400">
					{stats?.freeUsers ?? 0}
				</p>
				<p className="text-xs text-muted-foreground">Free</p>
			</Card>
			<Card className="p-4">
				<p className="text-2xl font-bold text-emerald-400">
					{stats?.proUsers ?? 0}
				</p>
				<p className="text-xs text-muted-foreground">Pro</p>
			</Card>
			<Card className="p-4">
				<p className="text-2xl font-bold text-amber-400">
					{stats?.adminUsers ?? 0}
				</p>
				<p className="text-xs text-muted-foreground">Admins</p>
			</Card>
			<Card className="p-4">
				<p className="text-2xl font-bold text-purple-400">
					{filteredUsers?.length ?? 0}
				</p>
				<p className="text-xs text-muted-foreground">Showing</p>
			</Card>
		</div>
	);
}
