import { toast } from "sonner";
import { useCommand } from "@/lib/data";
import { api } from "../../../../server/api";
import type { Id } from "../../../../server/model";
import type { useScraperAdminData } from "./useScraperAdminData";

export function useScraperValidationActions({
	setRetryingIds,
	validationMunicipalityId,
	setValidationMunicipalityId,
	validationSourceUrl,
	setValidationSourceUrl,
	validationPlatform,
	setValidationPlatform,
	setIsValidating,
	setValidationResult,
	municipalities,
}: Pick<
	ReturnType<typeof useScraperAdminData>,
	| "setRetryingIds"
	| "validationMunicipalityId"
	| "setValidationMunicipalityId"
	| "validationSourceUrl"
	| "setValidationSourceUrl"
	| "validationPlatform"
	| "setValidationPlatform"
	| "setIsValidating"
	| "setValidationResult"
	| "municipalities"
>) {
	const validateScraper = useCommand(
		api.functions.scrapers.actions.validateScraper,
	);
	const retryJob = useCommand(api.functions.scrapeJobs.mutations.retry);
	const handleRetryJob = async (jobId: Id<"scrapeJobs">, muniName: string) => {
		setRetryingIds((prev) => new Set(prev).add(jobId));
		try {
			const result = await retryJob({ jobId });
			if (result.scheduled) {
				toast.success(`Retry scheduled for ${muniName}`);
			} else {
				toast.error(result.error ?? "Failed to retry");
			}
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Failed to retry job";
			toast.error(message);
		} finally {
			setRetryingIds((prev) => {
				const next = new Set(prev);
				next.delete(jobId);
				return next;
			});
		}
	};
	const handleValidationMunicipalityChange = (value: string) => {
		setValidationMunicipalityId(value);
		setValidationPlatform("auto");
		if (value === "source-url") return;
		const selected = municipalities?.find((muni) => muni._id === value);
		setValidationSourceUrl(selected?.meetingsPageUrl ?? "");
	};
	const handleValidateScraper = async () => {
		const sourceUrl = validationSourceUrl.trim();
		const municipalityId =
			validationMunicipalityId === "source-url"
				? undefined
				: (validationMunicipalityId as Id<"municipalities">);
		const platform =
			validationPlatform === "auto"
				? undefined
				: (validationPlatform as
						| "granicus"
						| "civicplus"
						| "generic"
						| "manual");
		setIsValidating(true);
		try {
			const result = await validateScraper({
				municipalityId,
				sourceUrl: sourceUrl || undefined,
				platform,
			});
			setValidationResult(result);
			if (result.status === "failed") {
				toast.error("Validation failed");
			} else if (result.status === "partial") {
				toast.warning("Validation completed with warnings");
			} else {
				toast.success("Validation passed");
			}
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Validation failed";
			toast.error(message);
		} finally {
			setIsValidating(false);
		}
	};
	return {
		handleRetryJob,
		handleValidationMunicipalityChange,
		handleValidateScraper,
	};
}
