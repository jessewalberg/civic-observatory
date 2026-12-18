import { Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";

import type { UsersView } from "./useUserEditActions";

export function UserFilters({ view }: { view: UsersView }) {
	const {
		searchQuery,
		setSearchQuery,
		filterTier,
		setFilterTier,
		filterRole,
		setFilterRole,
	} = view;
	return (
		<Card className="p-4 mb-6">
			<div className="flex flex-col sm:flex-row gap-4">
				<div className="flex-1">
					<div className="relative">
						<Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
						<Input
							placeholder="Search by email or name..."
							value={searchQuery}
							onChange={(e) => setSearchQuery(e.target.value)}
							className="pl-10"
						/>
					</div>
				</div>
				<Select value={filterTier} onValueChange={setFilterTier}>
					<SelectTrigger className="w-[130px]">
						<SelectValue placeholder="Tier" />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="all">All Tiers</SelectItem>
						<SelectItem value="free">Free</SelectItem>
						<SelectItem value="pro">Pro</SelectItem>
					</SelectContent>
				</Select>
				<Select value={filterRole} onValueChange={setFilterRole}>
					<SelectTrigger className="w-[130px]">
						<SelectValue placeholder="Role" />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="all">All Roles</SelectItem>
						<SelectItem value="admin">Admins</SelectItem>
						<SelectItem value="user">Users</SelectItem>
					</SelectContent>
				</Select>
			</div>
		</Card>
	);
}
