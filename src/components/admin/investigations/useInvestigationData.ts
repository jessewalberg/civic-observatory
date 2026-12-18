import { useEffect, useMemo, useState } from "react";
import { useCommand, useRead } from "@/lib/data";
import { api } from "../../../../server/api";
import type { Id } from "../../../../server/model";

export function useInvestigationData() {
	const [selectedMunicipalityId, setSelectedMunicipalityId] = useState("");
	const [isBulkRequeueing, setIsBulkRequeueing] = useState(false);
	const [busyMeetingIds, setBusyMeetingIds] = useState<Set<string>>(new Set());
	const [actionState, setActionState] = useState<{
		type: "running" | "success" | "error";
		message: string;
		timestamp: number;
	}>({
		type: "success",
		message:
			"Pick a municipality and run a requeue action to start processing.",
		timestamp: Date.now(),
	});
	const isAdmin = useRead(api.functions.users.queries.isAdmin, {});
	const municipalities = useRead(api.functions.municipalities.queries.list, {
		activeOnly: true,
	});
	const audit = useRead(
		api.functions.meetings.queries.adminInvestigateMunicipality,
		selectedMunicipalityId
			? {
					municipalityId: selectedMunicipalityId as Id<"municipalities">,
					sampleLimit: 50,
					staleProcessingMinutes: 10,
				}
			: "skip",
	);
	const requeueMeeting = useCommand(
		api.functions.meetings.mutations.adminRequeueMeeting,
	);
	const requeueMunicipality = useCommand(
		api.functions.meetings.mutations.adminRequeueMunicipalityCandidates,
	);
	const unstickProcessing = useCommand(
		api.functions.meetings.mutations.adminUnstickMunicipalityProcessing,
	);
	useEffect(() => {
		if (
			!selectedMunicipalityId &&
			municipalities &&
			municipalities.length > 0
		) {
			setSelectedMunicipalityId(municipalities[0]._id);
		}
	}, [municipalities, selectedMunicipalityId]);
	const municipalityOptions = useMemo(
		() =>
			(municipalities ?? [])
				.slice()
				.sort((a, b) =>
					`${a.state}-${a.name}`.localeCompare(`${b.state}-${b.name}`),
				),
		[municipalities],
	);
	return {
		selectedMunicipalityId,
		setSelectedMunicipalityId,
		isBulkRequeueing,
		setIsBulkRequeueing,
		busyMeetingIds,
		setBusyMeetingIds,
		actionState,
		setActionState,
		isAdmin,
		municipalities,
		audit,
		requeueMeeting,
		requeueMunicipality,
		unstickProcessing,
		municipalityOptions,
	};
}
