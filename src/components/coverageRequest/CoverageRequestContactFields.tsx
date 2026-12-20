import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { CoverageRequestFormView } from "./useCoverageRequestForm";

export function CoverageRequestContactFields({
	view,
}: {
	view: CoverageRequestFormView;
}) {
	const {
		formId,
		isAuthenticated,
		isUserLoading,
		websiteUrl,
		setWebsiteUrl,
		meetingsPageUrl,
		setMeetingsPageUrl,
		requesterEmail,
		setRequesterEmail,
	} = view;
	return (
		<>
			<div className="grid gap-4 sm:grid-cols-2">
				<div className="space-y-2">
					<Label htmlFor={`${formId}-website`}>Website</Label>
					<Input
						id={`${formId}-website`}
						type="url"
						value={websiteUrl}
						onChange={(event) => setWebsiteUrl(event.target.value)}
						placeholder="https://www.example.gov"
					/>
				</div>
				<div className="space-y-2">
					<Label htmlFor={`${formId}-meetings`}>Meetings page</Label>
					<Input
						id={`${formId}-meetings`}
						type="url"
						value={meetingsPageUrl}
						onChange={(event) => setMeetingsPageUrl(event.target.value)}
						placeholder="https://www.example.gov/agendas"
					/>
				</div>
			</div>

			<div className="space-y-2">
				<Label htmlFor={`${formId}-email`}>Notification email</Label>
				<Input
					id={`${formId}-email`}
					type="email"
					value={requesterEmail}
					onChange={(event) => setRequesterEmail(event.target.value)}
					placeholder="you@example.com"
					disabled={isAuthenticated}
					required={!isAuthenticated && !isUserLoading}
				/>
			</div>
		</>
	);
}
