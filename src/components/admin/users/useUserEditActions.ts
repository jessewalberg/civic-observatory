import { toast } from "sonner";
import type { Id } from "../../../../server/model";
import type { useUsersAdminData } from "./useUsersAdminData";

export function useUserEditActions({
	searchQuery,
	filterTier,
	filterRole,
	editingUser,
	setEditingUser,
	setIsSubmitting,
	users,
	adminUpdateUser,
}: Pick<
	ReturnType<typeof useUsersAdminData>,
	| "searchQuery"
	| "filterTier"
	| "filterRole"
	| "editingUser"
	| "setEditingUser"
	| "setIsSubmitting"
	| "users"
	| "adminUpdateUser"
>) {
	const filteredUsers = users?.filter((u) => {
		const matchesSearch =
			!searchQuery ||
			u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
			u.name?.toLowerCase().includes(searchQuery.toLowerCase());
		const matchesTier = filterTier === "all" || u.tier === filterTier;
		const matchesRole =
			filterRole === "all" ||
			(filterRole === "admin" && u.isAdmin) ||
			(filterRole === "user" && !u.isAdmin);
		return matchesSearch && matchesTier && matchesRole;
	});
	const handleUpdateUser = async () => {
		if (!editingUser) return;
		setIsSubmitting(true);
		try {
			await adminUpdateUser({
				userId: editingUser.id,
				tier: editingUser.tier,
				isAdmin: editingUser.isAdmin,
			});
			toast.success("User updated");
			setEditingUser(null);
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Failed to update";
			toast.error(message);
		} finally {
			setIsSubmitting(false);
		}
	};
	const quickSetTier = async (userId: Id<"users">, tier: "free" | "pro") => {
		try {
			await adminUpdateUser({
				userId,
				tier,
			});
			toast.success(`User set to ${tier}`);
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Failed to update";
			toast.error(message);
		}
	};
	const quickToggleAdmin = async (
		userId: Id<"users">,
		currentIsAdmin: boolean,
	) => {
		try {
			await adminUpdateUser({
				userId,
				isAdmin: !currentIsAdmin,
			});
			toast.success(currentIsAdmin ? "Admin removed" : "Admin granted");
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Failed to update";
			toast.error(message);
		}
	};
	return { filteredUsers, handleUpdateUser, quickSetTier, quickToggleAdmin };
}

export type UsersView = ReturnType<typeof useUsersAdminData> &
	ReturnType<typeof useUserEditActions>;
