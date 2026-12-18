import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { DeleteMunicipalityDialog } from "@/components/admin/municipalities/DeleteMunicipalityDialog";
import { MunicipalitiesAccessDenied } from "@/components/admin/municipalities/MunicipalitiesAccessDenied";
import { MunicipalitiesHeader } from "@/components/admin/municipalities/MunicipalitiesHeader";
import { MunicipalitiesLoadingState } from "@/components/admin/municipalities/MunicipalitiesLoadingState";
import { MunicipalitiesTableCard } from "@/components/admin/municipalities/MunicipalitiesTableCard";
import { MunicipalityDialogFooter } from "@/components/admin/municipalities/MunicipalityDialogFooter";
import { MunicipalityFilters } from "@/components/admin/municipalities/MunicipalityFilters";
import { MunicipalityLocationFields } from "@/components/admin/municipalities/MunicipalityLocationFields";
import { MunicipalitySourceFields } from "@/components/admin/municipalities/MunicipalitySourceFields";
import { MunicipalityStats } from "@/components/admin/municipalities/MunicipalityStats";
import {
	TIMEZONES,
	US_STATES,
} from "@/components/admin/municipalities/municipalityOptions";
import {
	initialFormData,
	type Platform,
} from "@/components/admin/municipalities/municipalityTypes";
import { useMunicipalityAdminData } from "@/components/admin/municipalities/useMunicipalityAdminData";
import { useMunicipalityCreateAndScrape } from "@/components/admin/municipalities/useMunicipalityCreateAndScrape";
import { useMunicipalityEditActions } from "@/components/admin/municipalities/useMunicipalityEditActions";
import {
	type MunicipalitiesView,
	useMunicipalityToggleActions,
} from "@/components/admin/municipalities/useMunicipalityToggleActions";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { requireAuth } from "@/lib/serverAuth";

export const Route = createFileRoute("/admin/municipalities")({
	beforeLoad: async () => {
		await requireAuth();
	},
	head: () => ({
		meta: [
			{ title: "Manage Municipalities | Civic Observatory Admin" },
			{ name: "description", content: "Add and manage municipalities" },
			{ name: "robots", content: "noindex, nofollow" },
		],
	}),
	component: MunicipalitiesAdminPage,
});
function MunicipalitiesAdminPage() {
	return <MunicipalitiesContent />;
}
function MunicipalitiesContent() {
	const v0 = useMunicipalityAdminData();
	const v1 = useMunicipalityCreateAndScrape(v0);
	const v2 = useMunicipalityEditActions(v0);
	const v3 = useMunicipalityToggleActions(v0);
	const view = { ...v0, ...v1, ...v2, ...v3 };
	const { isAdmin, municipalities } = view;
	const isLoading = isAdmin === undefined || municipalities === undefined;
	if (isLoading) {
		return <MunicipalitiesLoadingState />;
	}
	if (!isAdmin) {
		return <MunicipalitiesAccessDenied />;
	}
	// Filter municipalities
	return (
		<div className="min-h-screen bg-background">
			<div className="container mx-auto px-4 py-8">
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.4 }}
				>
					{/* Header */}
					<MunicipalitiesHeader view={view} />

					{/* Filters */}
					<MunicipalityFilters view={view} />

					{/* Stats */}
					<MunicipalityStats view={view} />

					{/* Table */}
					<MunicipalitiesTableCard view={view} />
				</motion.div>
			</div>

			{/* Create/Edit Dialog */}
			<MunicipalityFormDialog view={view} />

			{/* Delete Confirmation Dialog */}
			<DeleteMunicipalityDialog view={view} />
		</div>
	);
}

function MunicipalityFormDialog({ view }: { view: MunicipalitiesView }) {
	const {
		isCreateOpen,
		editingId,
		setIsCreateOpen,
		setEditingId,
		setFormData,
	} = view;
	return (
		<Dialog
			open={isCreateOpen || editingId !== null}
			onOpenChange={(open) => {
				if (!open) {
					setIsCreateOpen(false);
					setEditingId(null);
					setFormData(initialFormData);
				}
			}}
		>
			<DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
				<MunicipalityDialogHeader view={view} />

				<div className="grid gap-4 py-4">
					<MunicipalityNameStateFields view={view} />

					<MunicipalityLocationFields view={view} />

					<MunicipalityTimezonePlatformFields view={view} />

					<MunicipalitySourceFields view={view} />
				</div>

				<MunicipalityDialogFooter view={view} />
			</DialogContent>
		</Dialog>
	);
}

function MunicipalityDialogHeader({ view }: { view: MunicipalitiesView }) {
	const { editingId } = view;
	return (
		<DialogHeader>
			<DialogTitle>
				{editingId ? "Edit Municipality" : "Add Municipality"}
			</DialogTitle>
			<DialogDescription>
				{editingId
					? "Update the municipality details."
					: "Add a new municipality to track."}
			</DialogDescription>
		</DialogHeader>
	);
}

function MunicipalityNameStateFields({ view }: { view: MunicipalitiesView }) {
	const { formId, formData, setFormData } = view;
	return (
		<div className="grid grid-cols-2 gap-4">
			<div className="space-y-2">
				<Label htmlFor={`${formId}-name`}>Name *</Label>
				<Input
					id={`${formId}-name`}
					value={formData.name}
					onChange={(e) => setFormData((f) => ({ ...f, name: e.target.value }))}
					placeholder="City of Example"
				/>
			</div>
			<div className="space-y-2">
				<Label htmlFor={`${formId}-state`}>State *</Label>
				<Select
					value={formData.state}
					onValueChange={(value) =>
						setFormData((f) => ({ ...f, state: value }))
					}
				>
					<SelectTrigger>
						<SelectValue placeholder="Select state" />
					</SelectTrigger>
					<SelectContent>
						{US_STATES.map((state) => (
							<SelectItem key={state} value={state}>
								{state}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			</div>
		</div>
	);
}

function MunicipalityTimezonePlatformFields({
	view,
}: {
	view: MunicipalitiesView;
}) {
	const { formId, formData, setFormData } = view;
	return (
		<div className="grid grid-cols-2 gap-4">
			<div className="space-y-2">
				<Label htmlFor={`${formId}-timezone`}>Timezone</Label>
				<Select
					value={formData.timezone}
					onValueChange={(value) =>
						setFormData((f) => ({ ...f, timezone: value }))
					}
				>
					<SelectTrigger>
						<SelectValue placeholder="Select timezone" />
					</SelectTrigger>
					<SelectContent>
						{TIMEZONES.map((tz) => (
							<SelectItem key={tz} value={tz}>
								{tz.replace("America/", "").replace("Pacific/", "")}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			</div>
			<div className="space-y-2">
				<Label htmlFor={`${formId}-platform`}>Platform *</Label>
				<Select
					value={formData.platform}
					onValueChange={(value: Platform) =>
						setFormData((f) => ({ ...f, platform: value }))
					}
				>
					<SelectTrigger>
						<SelectValue placeholder="Select platform" />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="granicus">Granicus</SelectItem>
						<SelectItem value="civicplus">CivicPlus</SelectItem>
						<SelectItem value="generic">Generic</SelectItem>
						<SelectItem value="manual">Manual Only</SelectItem>
					</SelectContent>
				</Select>
			</div>
		</div>
	);
}
