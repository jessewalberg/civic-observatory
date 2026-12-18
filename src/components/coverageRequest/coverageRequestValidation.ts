export function coverageRequestError({
	municipality,
	state,
	email,
	isAuthenticated,
	isUserLoading,
}: {
	municipality: string;
	state: string;
	email: string;
	isAuthenticated: boolean;
	isUserLoading: boolean;
}): string | null {
	if (!municipality) {
		return "Municipality name is required";
	}
	if (!state) {
		return "State is required";
	}
	if (!isAuthenticated && !isUserLoading && !email) {
		return "Email is required for coverage notifications";
	}
	return null;
}

export function buildCoverageRequestPayload({
	municipality,
	state,
	email,
	websiteUrl,
	meetingsPageUrl,
	topicInterests,
	notes,
}: {
	municipality: string;
	state: string;
	email: string;
	websiteUrl: string;
	meetingsPageUrl: string;
	topicInterests: string[];
	notes: string;
}) {
	return {
		municipalityName: municipality,
		state,
		websiteUrl: websiteUrl.trim() || undefined,
		meetingsPageUrl: meetingsPageUrl.trim() || undefined,
		requesterEmail: email || undefined,
		topicInterests,
		notes: notes.trim() || undefined,
	};
}
