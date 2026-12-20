import { useId, useState } from "react";
import { useCommand, useRead } from "@/lib/data";
import { api } from "../../../../server/api";
import type { Id } from "../../../../server/model";

export function useUsersAdminData() {
	const formId = useId();
	const [searchQuery, setSearchQuery] = useState("");
	const [filterTier, setFilterTier] = useState<string>("all");
	const [filterRole, setFilterRole] = useState<string>("all");
	const [editingUser, setEditingUser] = useState<{
		id: Id<"users">;
		email: string;
		name?: string;
		tier: "free" | "pro";
		isAdmin: boolean;
	} | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);
	// Queries
	const isAdmin = useRead(api.functions.users.queries.isAdmin, {});
	const usersResult = useRead(api.functions.users.queries.listAll, {
		limit: 500,
	});
	const stats = useRead(api.functions.users.queries.getAdminStats, {});
	// Handle the paginated users result
	const users = Array.isArray(usersResult)
		? usersResult
		: (usersResult?.users ?? []);
	// Mutations
	const adminUpdateUser = useCommand(
		api.functions.users.mutations.adminUpdateUser,
	);
	const isLoading = isAdmin === undefined || usersResult === undefined;
	return {
		formId,
		searchQuery,
		setSearchQuery,
		filterTier,
		setFilterTier,
		filterRole,
		setFilterRole,
		editingUser,
		setEditingUser,
		isSubmitting,
		setIsSubmitting,
		isAdmin,
		stats,
		users,
		adminUpdateUser,
		isLoading,
	};
}
