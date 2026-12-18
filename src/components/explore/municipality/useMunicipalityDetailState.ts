import { useId, useState } from "react";
import { useRead } from "@/lib/data";
import { usePublicAuthState } from "@/lib/publicAuth";
import { api } from "../../../../server/api";
import type { MunicipalityDetailLoaderData } from "./municipalityDetailTypes";

export function useMunicipalityDetailState({
	municipalityId,
	loaderData,
}: {
	municipalityId: string;
	loaderData: MunicipalityDetailLoaderData;
}) {
	const recentSummaries = loaderData.recentSummaries ?? [];
	const publicAuth = usePublicAuthState();
	const isAuthenticated = publicAuth.isAuthenticated;
	const [meetingType, setMeetingType] = useState<string>("");
	const [cursor, setCursor] = useState<string | null>(null);
	const [showSubscribeModal, setShowSubscribeModal] = useState(false);
	const recentSummariesHeadingId = useId();
	// Fetch municipality details
	const queriedMunicipality = useRead(
		api.functions.municipalities.queries.getByIdentifier,
		{ identifier: municipalityId },
	);
	const municipality =
		queriedMunicipality === undefined
			? loaderData.municipality
			: queriedMunicipality;
	const resolvedMunicipalityId = municipality?._id;
	const user = publicAuth.user;
	return {
		recentSummaries,
		publicAuth,
		isAuthenticated,
		meetingType,
		setMeetingType,
		cursor,
		setCursor,
		showSubscribeModal,
		setShowSubscribeModal,
		recentSummariesHeadingId,
		municipality,
		resolvedMunicipalityId,
		user,
	};
}
