import { createFileRoute } from "@tanstack/react-router";
import { Building2 } from "lucide-react";
import { motion } from "motion/react";
import { UsageLimitExceeded } from "@/components/UsageLimitExceeded";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { UploadContentInput } from "@/components/upload/UploadContentInput";
import { UploadDateField } from "@/components/upload/UploadDateField";
import { UploadHeader } from "@/components/upload/UploadHeader";
import { UploadSubmitButton } from "@/components/upload/UploadSubmitButton";
import { UploadTitleField } from "@/components/upload/UploadTitleField";
import { meetingTypes } from "@/components/upload/uploadConstants";
import type { MeetingType } from "@/components/upload/uploadTypes";
import { useUploadFileHandlers } from "@/components/upload/useUploadFileHandlers";
import { useUploadProgress } from "@/components/upload/useUploadProgress";
import { useUploadState } from "@/components/upload/useUploadState";
import {
	type UploadView,
	useUploadSubmit,
} from "@/components/upload/useUploadSubmit";
import { NOINDEX_ROBOTS } from "@/lib/seo";
import { requireAuth } from "@/lib/serverAuth";

export const Route = createFileRoute("/dashboard/upload")({
	beforeLoad: async () => {
		await requireAuth();
	},
	head: () => ({
		meta: [
			{ title: "Upload Meeting | Civic Observatory" },
			{
				name: "description",
				content: "Upload a meeting document for AI summarization",
			},
			{ name: "robots", content: NOINDEX_ROBOTS },
		],
	}),
	component: UploadPage,
});
function UploadPage() {
	const v0 = useUploadState();
	const v1 = useUploadFileHandlers(v0);
	const v2 = useUploadProgress(v0);
	const v3 = useUploadSubmit({ ...v0, ...v2 });
	const view = { ...v0, ...v1, ...v2, ...v3 };
	const { usageCheck, handleSubmit } = view;
	// Usage limit check
	if (usageCheck && !usageCheck.allowed) {
		return (
			<UsageLimitExceeded
				title="Monthly Upload Limit Reached"
				description="You've used all your meeting uploads for this month."
				currentUsage={usageCheck.currentUsage}
				limit={usageCheck.limit}
				resetsAt={usageCheck.resetsAt}
				tier={usageCheck.tier as "anonymous" | "free" | "pro"}
				action="meeting_upload"
				signInUrl="/sign-in"
			/>
		);
	}
	return (
		<div className="min-h-screen bg-background">
			<div className="container mx-auto px-4 py-8 max-w-2xl">
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.4 }}
				>
					{/* Header */}
					<UploadHeader view={view} />

					{/* Form */}
					<Card className="p-6">
						<form onSubmit={handleSubmit} className="space-y-6">
							{/* Municipality */}
							<UploadMunicipalityField view={view} />

							{/* Title */}
							<UploadTitleField view={view} />

							{/* Type and Date row */}
							<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
								{/* Meeting Type */}
								<UploadTypeField view={view} />

								{/* Meeting Date */}
								<UploadDateField view={view} />
							</div>

							{/* Content Input Mode Toggle */}
							<UploadContentInput view={view} />

							{/* Submit Button */}
							<UploadSubmitButton view={view} />
						</form>
					</Card>
				</motion.div>
			</div>
		</div>
	);
}

function UploadMunicipalityField({ view }: { view: UploadView }) {
	const { formId, municipalityId, setMunicipalityId, municipalities } = view;
	return (
		<div className="space-y-2">
			<Label
				htmlFor={`${formId}-municipality`}
				className="flex items-center gap-2"
			>
				<Building2 className="h-4 w-4" />
				Municipality *
			</Label>
			<Select value={municipalityId} onValueChange={setMunicipalityId}>
				<SelectTrigger>
					<SelectValue placeholder="Select a municipality" />
				</SelectTrigger>
				<SelectContent>
					{municipalities?.map((muni) => (
						<SelectItem key={muni._id} value={muni._id}>
							{muni.name}, {muni.state}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</div>
	);
}

function UploadTypeField({ view }: { view: UploadView }) {
	const { formId, meetingType, setMeetingType } = view;
	return (
		<div className="space-y-2">
			<Label htmlFor={`${formId}-meetingType`}>Meeting Type *</Label>
			<Select
				value={meetingType}
				onValueChange={(v) => setMeetingType(v as MeetingType)}
			>
				<SelectTrigger>
					<SelectValue placeholder="Select type" />
				</SelectTrigger>
				<SelectContent>
					{meetingTypes.map((type) => (
						<SelectItem key={type.value} value={type.value}>
							{type.label}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</div>
	);
}
