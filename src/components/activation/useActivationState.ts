import { useState } from "react";
import { useRead } from "@/lib/data";
import { api } from "../../../server/api";
import type { Id } from "../../../server/model";

export function useActivationState() {
	const [searchQuery, setSearchQuery] = useState("");
	const [selectedState, setSelectedState] = useState("");
	const [selectedMunicipalityId, setSelectedMunicipalityId] =
		useState<Id<"municipalities"> | null>(null);
	const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
	const [selectedMeetingTypes, setSelectedMeetingTypes] = useState<string[]>(
		[],
	);
	const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState(false);
	const [isCoverageRequestOpen, setIsCoverageRequestOpen] = useState(false);
	const user = useRead(api.functions.users.queries.current, {});
	const normalizedSearchQuery = searchQuery.trim();
	return {
		searchQuery,
		setSearchQuery,
		selectedState,
		setSelectedState,
		selectedMunicipalityId,
		setSelectedMunicipalityId,
		selectedTopics,
		setSelectedTopics,
		selectedMeetingTypes,
		setSelectedMeetingTypes,
		isSubscriptionModalOpen,
		setIsSubscriptionModalOpen,
		isCoverageRequestOpen,
		setIsCoverageRequestOpen,
		user,
		normalizedSearchQuery,
	};
}
