import { useId, useState } from "react";
import { useCommand, useRead } from "@/lib/data";
import { api } from "../../../../server/api";
import type { Id } from "../../../../server/model";
import {
	initialFormData,
	type MunicipalityFormData,
} from "./municipalityTypes";

export function useMunicipalityAdminData() {
	const formId = useId();
	const [searchQuery, setSearchQuery] = useState("");
	const [filterPlatform, setFilterPlatform] = useState<string>("all");
	const [filterStatus, setFilterStatus] = useState<string>("all");
	const [filterScrapeStatus, setFilterScrapeStatus] = useState<string>("all");
	const [scrapingIds, setScrapingIds] = useState<Set<string>>(new Set());
	const [editingId, setEditingId] = useState<Id<"municipalities"> | null>(null);
	const [isCreateOpen, setIsCreateOpen] = useState(false);
	const [deleteConfirmId, setDeleteConfirmId] =
		useState<Id<"municipalities"> | null>(null);
	const [formData, setFormData] =
		useState<MunicipalityFormData>(initialFormData);
	const [isSubmitting, setIsSubmitting] = useState(false);
	// Queries
	const isAdmin = useRead(api.functions.users.queries.isAdmin, {});
	const municipalities = useRead(api.functions.municipalities.queries.list, {});
	// Mutations
	const createMunicipality = useCommand(
		api.functions.municipalities.mutations.create,
	);
	const updateMunicipality = useCommand(
		api.functions.municipalities.mutations.update,
	);
	const deleteMunicipality = useCommand(
		api.functions.municipalities.mutations.remove,
	);
	const toggleActive = useCommand(
		api.functions.municipalities.mutations.toggleActive,
	);
	const verifyMunicipality = useCommand(
		api.functions.municipalities.mutations.verify,
	);
	// Actions
	const triggerScrape = useCommand(
		api.functions.scrapeJobs.mutations.triggerScrape,
	);
	return {
		formId,
		searchQuery,
		setSearchQuery,
		filterPlatform,
		setFilterPlatform,
		filterStatus,
		setFilterStatus,
		filterScrapeStatus,
		setFilterScrapeStatus,
		scrapingIds,
		setScrapingIds,
		editingId,
		setEditingId,
		isCreateOpen,
		setIsCreateOpen,
		deleteConfirmId,
		setDeleteConfirmId,
		formData,
		setFormData,
		isSubmitting,
		setIsSubmitting,
		isAdmin,
		municipalities,
		createMunicipality,
		updateMunicipality,
		deleteMunicipality,
		toggleActive,
		verifyMunicipality,
		triggerScrape,
	};
}
