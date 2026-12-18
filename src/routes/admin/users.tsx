import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { EditUserDialog } from "@/components/admin/users/EditUserDialog";
import { UserFilters } from "@/components/admin/users/UserFilters";
import { UserStatGrid } from "@/components/admin/users/UserStatGrid";
import { UsersAccessDenied } from "@/components/admin/users/UsersAccessDenied";
import { UsersHeader } from "@/components/admin/users/UsersHeader";
import { UsersLoadingState } from "@/components/admin/users/UsersLoadingState";
import { UserTableCard } from "@/components/admin/users/UserTableCard";
import { useUserEditActions } from "@/components/admin/users/useUserEditActions";
import { useUsersAdminData } from "@/components/admin/users/useUsersAdminData";
import { requireAuth } from "@/lib/serverAuth";

export const Route = createFileRoute("/admin/users")({
	beforeLoad: async () => {
		await requireAuth();
	},
	head: () => ({
		meta: [
			{ title: "Manage Users | Civic Observatory Admin" },
			{ name: "description", content: "User management and administration" },
			{ name: "robots", content: "noindex, nofollow" },
		],
	}),
	component: UsersAdminPage,
});
function UsersAdminPage() {
	return <UsersContent />;
}
function UsersContent() {
	const v0 = useUsersAdminData();
	const v1 = useUserEditActions(v0);
	const view = { ...v0, ...v1 };
	const { isAdmin, isLoading } = view;
	if (isLoading) {
		return <UsersLoadingState />;
	}
	if (!isAdmin) {
		return <UsersAccessDenied />;
	}
	return (
		<div className="min-h-screen bg-background">
			<div className="container mx-auto px-4 py-8">
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.4 }}
				>
					{/* Header */}
					<UsersHeader />

					{/* Filters */}
					<UserFilters view={view} />

					{/* Stats */}
					<UserStatGrid view={view} />

					{/* Table */}
					<UserTableCard view={view} />
				</motion.div>
			</div>

			{/* Edit User Dialog */}
			<EditUserDialog view={view} />
		</div>
	);
}
