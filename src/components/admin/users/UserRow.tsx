import { Crown, ShieldCheck, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
import { formatDate, formatRelativeTime } from "./usersFormat";
import type { UsersView } from "./useUserEditActions";

export function UserRow({
	view,
	user,
}: {
	view: UsersView;
	user: NonNullable<UsersView["filteredUsers"]>[number];
}) {
	const { quickSetTier, quickToggleAdmin, setEditingUser } = view;
	return (
		<TableRow>
			<TableCell>
				<div className="flex items-center gap-3">
					{user.avatarUrl ? (
						<img
							src={user.avatarUrl}
							alt={user.name ?? user.email}
							className="w-8 h-8 rounded-full"
						/>
					) : (
						<div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
							<User className="h-4 w-4 text-muted-foreground" />
						</div>
					)}
					<div className="flex flex-col">
						<span className="font-medium text-foreground">
							{user.name ?? "No name"}
						</span>
						<span className="text-xs text-muted-foreground">{user.email}</span>
					</div>
				</div>
			</TableCell>
			<TableCell>
				<Badge
					variant={user.tier === "pro" ? "success" : "secondary"}
					className="text-xs cursor-pointer"
					onClick={() =>
						quickSetTier(user._id, user.tier === "pro" ? "free" : "pro")
					}
				>
					{user.tier === "pro" && <Crown className="h-3 w-3 mr-1" />}
					{user.tier}
				</Badge>
			</TableCell>
			<TableCell>
				<Badge
					variant={user.isAdmin ? "warning" : "outline"}
					className="text-xs cursor-pointer"
					onClick={() => quickToggleAdmin(user._id, user.isAdmin === true)}
				>
					{user.isAdmin ? (
						<>
							<ShieldCheck className="h-3 w-3 mr-1" />
							Admin
						</>
					) : (
						"User"
					)}
				</Badge>
			</TableCell>
			<TableCell className="text-sm text-muted-foreground">
				{formatDate(user.createdAt)}
			</TableCell>
			<TableCell className="text-sm text-muted-foreground">
				{formatRelativeTime(user.lastLoginAt)}
			</TableCell>
			<TableCell className="text-right">
				<div className="flex items-center justify-end gap-2">
					<Button
						variant="ghost"
						size="sm"
						onClick={() =>
							setEditingUser({
								id: user._id,
								email: user.email,
								name: user.name,
								tier: user.tier,
								isAdmin: user.isAdmin === true,
							})
						}
					>
						Edit
					</Button>
				</div>
			</TableCell>
		</TableRow>
	);
}
