import { toast } from "sonner";
import { useCommand } from "@/lib/data";
import { api } from "../../../../server/api";
import type { Id } from "../../../../server/model";
import type { useScraperAdminData } from "./useScraperAdminData";

export function useScraperScrapeActions({
	setScrapingIds,
	setBatchRunning,
}: Pick<
	ReturnType<typeof useScraperAdminData>,
	"setScrapingIds" | "setBatchRunning"
>) {
	const triggerScrape = useCommand(
		api.functions.scrapeJobs.mutations.triggerScrape,
	);
	const batchRescrape = useCommand(
		api.functions.scrapers.actions.batchRescrape,
	);
	const triggerScrapeAllDue = useCommand(
		api.functions.scrapers.actions.triggerScrapeAllDue,
	);
	const handleScrapeNow = async (
		municipalityId: Id<"municipalities">,
		municipalityName: string,
	) => {
		setScrapingIds((prev) => new Set(prev).add(municipalityId));
		try {
			await triggerScrape({ municipalityId });
			toast.success(`Scrape started for ${municipalityName}`);
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Failed to trigger scrape";
			toast.error(message);
		} finally {
			setScrapingIds((prev) => {
				const next = new Set(prev);
				next.delete(municipalityId);
				return next;
			});
		}
	};
	const handleBatchRescrape = async (
		label: string,
		opts: {
			platform?: "granicus" | "civicplus" | "generic";
			failedOnly?: boolean;
		},
	) => {
		setBatchRunning(label);
		try {
			const result = await batchRescrape({
				...opts,
				limit: 50,
			});
			if (result.scheduled === 0) {
				toast.info(`No municipalities matched for "${label}"`);
			} else {
				toast.success(
					`Scheduled ${result.scheduled} scrapes (${label}). Running staggered over ~${Math.ceil((result.scheduled * 30) / 60)} min.`,
				);
			}
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Batch scrape failed";
			toast.error(message);
		} finally {
			setBatchRunning(null);
		}
	};
	const handleScrapeAllDue = async () => {
		setBatchRunning("all-due");
		try {
			const result = await triggerScrapeAllDue({
				limit: 50,
			});
			if (result.scheduled === 0) {
				toast.info("No municipalities are due for scraping");
			} else {
				toast.success(
					`Scheduled ${result.scheduled} due scrapes. Running staggered over ~${Math.ceil((result.scheduled * 30) / 60)} min.`,
				);
			}
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Failed to trigger scrapes";
			toast.error(message);
		} finally {
			setBatchRunning(null);
		}
	};
	return { handleScrapeNow, handleBatchRescrape, handleScrapeAllDue };
}
