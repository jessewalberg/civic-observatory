import type { FormEvent } from "react";
import { useState } from "react";
import { toast } from "sonner";
import { useCommand } from "@/lib/data";
import { api } from "../../../server/api";
import {
	buildCoverageRequestPayload,
	coverageRequestError,
} from "./coverageRequestValidation";

export type CoverageRequestFields = {
	municipalityName: string;
	state: string;
	requesterEmail: string;
	websiteUrl: string;
	meetingsPageUrl: string;
	topicInterests: string[];
	notes: string;
};

export function useCoverageRequestSubmit(
	{
		onOpenChange,
		isAuthenticated,
		isUserLoading,
	}: {
		onOpenChange: (open: boolean) => void;
		isAuthenticated: boolean;
		isUserLoading: boolean;
	},
	{
		municipalityName,
		state,
		requesterEmail,
		websiteUrl,
		meetingsPageUrl,
		topicInterests,
		notes,
	}: CoverageRequestFields,
) {
	const createCoverageRequest = useCommand(
		api.functions.coverageRequests.mutations.create,
	);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const handleSubmit = async (event: FormEvent) => {
		event.preventDefault();
		const normalizedMunicipality = municipalityName.trim();
		const normalizedState = state.trim();
		const normalizedEmail = requesterEmail.trim();
		const validationError = coverageRequestError({
			municipality: normalizedMunicipality,
			state: normalizedState,
			email: normalizedEmail,
			isAuthenticated,
			isUserLoading,
		});
		if (validationError) {
			toast.error(validationError);
			return;
		}
		setIsSubmitting(true);
		try {
			await createCoverageRequest(
				buildCoverageRequestPayload({
					municipality: normalizedMunicipality,
					state: normalizedState,
					email: normalizedEmail,
					websiteUrl,
					meetingsPageUrl,
					topicInterests,
					notes,
				}),
			);
			toast.success("Coverage request saved");
			onOpenChange(false);
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Failed to save request";
			toast.error(message);
		} finally {
			setIsSubmitting(false);
		}
	};
	return { isSubmitting, handleSubmit };
}
