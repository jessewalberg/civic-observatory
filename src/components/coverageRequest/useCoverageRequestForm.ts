import { useEffect, useId, useState } from "react";
import type { CoverageRequestDialogProps } from "./coverageRequestTypes";
import { useCoverageRequestSubmit } from "./useCoverageRequestSubmit";

export function useCoverageRequestForm({
	open,
	onOpenChange,
	defaultMunicipalityName,
	defaultState,
	defaultTopicInterests,
	auth,
}: CoverageRequestDialogProps) {
	const formId = useId();
	const isAuthenticated = auth?.isAuthenticated ?? false;
	const isUserLoading = auth?.isLoading ?? false;
	const userEmail = auth?.userEmail;
	const [municipalityName, setMunicipalityName] = useState("");
	const [state, setState] = useState("");
	const [websiteUrl, setWebsiteUrl] = useState("");
	const [meetingsPageUrl, setMeetingsPageUrl] = useState("");
	const [requesterEmail, setRequesterEmail] = useState("");
	const [topicInterests, setTopicInterests] = useState<string[]>([]);
	const [notes, setNotes] = useState("");
	useEffect(() => {
		if (!open) return;
		setMunicipalityName(defaultMunicipalityName?.trim() ?? "");
		setState(defaultState?.trim() ?? "");
		setTopicInterests(defaultTopicInterests ?? []);
		setRequesterEmail("");
		setWebsiteUrl("");
		setMeetingsPageUrl("");
		setNotes("");
	}, [defaultMunicipalityName, defaultState, defaultTopicInterests, open]);
	useEffect(() => {
		if (!open || !userEmail) return;
		setRequesterEmail((current) => current || userEmail);
	}, [open, userEmail]);
	const toggleTopic = (topic: string) => {
		setTopicInterests((current) =>
			current.includes(topic)
				? current.filter((value) => value !== topic)
				: [...current, topic],
		);
	};
	const { isSubmitting, handleSubmit } = useCoverageRequestSubmit(
		{ onOpenChange, isAuthenticated, isUserLoading },
		{
			municipalityName,
			state,
			requesterEmail,
			websiteUrl,
			meetingsPageUrl,
			topicInterests,
			notes,
		},
	);
	return {
		formId,
		isAuthenticated,
		isUserLoading,
		municipalityName,
		setMunicipalityName,
		state,
		setState,
		websiteUrl,
		setWebsiteUrl,
		meetingsPageUrl,
		setMeetingsPageUrl,
		requesterEmail,
		setRequesterEmail,
		topicInterests,
		notes,
		setNotes,
		isSubmitting,
		toggleTopic,
		handleSubmit,
	};
}

export type CoverageRequestFormView = ReturnType<typeof useCoverageRequestForm>;
