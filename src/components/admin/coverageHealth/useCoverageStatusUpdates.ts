import { useState } from "react";
import { toast } from "sonner";
import { useCommand } from "@/lib/data";
import { api } from "../../../../server/api";
import type { Id } from "../../../../server/model";
import type { CoverageStatus } from "./coverageTypes";

type CoverageStatusChange = {
	municipalityId: string;
	municipalityName: string;
	status: CoverageStatus;
};

function failureMessage(error: unknown) {
	return error instanceof Error ? error.message : "Failed to update coverage";
}

export function useCoverageStatusUpdates() {
	const setCoverageStatus = useCommand(
		api.functions.municipalities.mutations.setCoverageStatus,
	);
	const [coverageUpdatingIds, setCoverageUpdatingIds] = useState<Set<string>>(
		() => new Set(),
	);
	const applyStatus = async (
		id: Id<"municipalities">,
		status: CoverageStatus,
		reasonText: string | undefined,
	) => {
		try {
			await setCoverageStatus({ id, status, reason: reasonText });
		} catch (error) {
			const message = failureMessage(error);
			if (status !== "published" || !/validation.*override/i.test(message)) {
				throw error;
			}
			const overrideReason = window.prompt(
				"Override reason required to publish without a passing validation",
			);
			if (!overrideReason?.trim()) {
				throw error;
			}
			await setCoverageStatus({
				id,
				status,
				reason: reasonText ?? "Operator override",
				overrideReason: overrideReason.trim(),
			});
		}
	};
	const handleCoverageStatusChange = async ({
		municipalityId,
		municipalityName,
		status,
	}: CoverageStatusChange) => {
		const reason = window.prompt(
			status === "published"
				? "Publish reason (optional)"
				: `Reason for ${status} coverage (optional)`,
		);
		if (reason === null) return;
		const reasonText = reason.trim() || undefined;
		setCoverageUpdatingIds((current) => new Set(current).add(municipalityId));
		try {
			await applyStatus(
				municipalityId as Id<"municipalities">,
				status,
				reasonText,
			);
			toast.success(`${municipalityName} coverage ${status}`);
		} catch (error) {
			toast.error(failureMessage(error));
		} finally {
			setCoverageUpdatingIds((current) => {
				const next = new Set(current);
				next.delete(municipalityId);
				return next;
			});
		}
	};
	return { coverageUpdatingIds, handleCoverageStatusChange };
}
