import { Loader2, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";

import type { UsersView } from "./useUserEditActions";

export function EditUserDialog({ view }: { view: UsersView }) {
	const {
		editingUser,
		setEditingUser,
		formId,
		handleUpdateUser,
		isSubmitting,
	} = view;
	return (
		<Dialog
			open={editingUser !== null}
			onOpenChange={(open) => !open && setEditingUser(null)}
		>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Edit User</DialogTitle>
					<DialogDescription>
						Update user tier and admin status for {editingUser?.email}
					</DialogDescription>
				</DialogHeader>

				{editingUser && (
					<div className="space-y-4 py-4">
						<div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
							<div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
								<User className="h-5 w-5 text-muted-foreground" />
							</div>
							<div>
								<p className="font-medium text-foreground">
									{editingUser.name ?? "No name"}
								</p>
								<p className="text-sm text-muted-foreground">
									{editingUser.email}
								</p>
							</div>
						</div>

						<div className="space-y-2">
							<Label htmlFor={`${formId}-tier`}>Tier</Label>
							<Select
								value={editingUser.tier}
								onValueChange={(value: "free" | "pro") =>
									setEditingUser((u) => (u ? { ...u, tier: value } : null))
								}
							>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="free">Free</SelectItem>
									<SelectItem value="pro">Pro</SelectItem>
								</SelectContent>
							</Select>
						</div>

						<div className="flex items-center gap-2">
							<input
								type="checkbox"
								id={`${formId}-isAdmin`}
								checked={editingUser.isAdmin}
								onChange={(e) =>
									setEditingUser((u) =>
										u ? { ...u, isAdmin: e.target.checked } : null,
									)
								}
								className="rounded border-border"
							/>
							<label
								htmlFor={`${formId}-isAdmin`}
								className="text-sm text-foreground cursor-pointer"
							>
								Admin privileges
							</label>
						</div>
					</div>
				)}

				<DialogFooter>
					<Button variant="outline" onClick={() => setEditingUser(null)}>
						Cancel
					</Button>
					<Button onClick={handleUpdateUser} disabled={isSubmitting}>
						{isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
						Save Changes
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
