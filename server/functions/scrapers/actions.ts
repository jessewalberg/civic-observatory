import { z } from "zod";
import { internal } from "../../api";
import { entityId } from "../../id";
import { defineTask, privateTask } from "../../procedure";
// Initialize scrapers when this module loads
import "../../scrapers/init";
import type { Id } from "../../model";
import {
	detectPlatform,
	findScraperForUrl,
	getScraper,
} from "../../scrapers/registry";
import type { Platform } from "../../scrapers/types";
import {
	buildScraperValidationReport,
	type ScraperValidationReport,
} from "../../scrapers/validation";
import {
	executeScrape,
	failScrapeJob,
	type RunScraperResult,
	scraperConfigFromMunicipality,
} from "./scrapeRun";
import { collectValidationOutcome } from "./validateRun";

// Result types for actions
interface ScrapeAllDueResult {
	scheduled: number;
	municipalities: Array<{
		municipalityId: string;
		name: string;
	}>;
}
type ValidateScraperResult = ScraperValidationReport & {
	success: boolean;
	runId: Id<"scraperValidationRuns">;
	municipalityId?: Id<"municipalities">;
	sourceUrl: string;
	configuredPlatform?: Platform;
	detectedPlatform: Platform;
	selectedPlatform?: Platform;
};
// ═══════════════════════════════════════════════════════════════
// RUN SCRAPER - Main action to scrape a municipality
// ═══════════════════════════════════════════════════════════════
export const runScraper = privateTask({
	args: {
		municipalityId: entityId("municipalities"),
		triggeredBy: z.union([
			z.literal("cron"),
			z.literal("manual"),
			z.literal("webhook"),
		]),
		triggeredByUserId: entityId("users").optional(),
	},
	handler: async (ctx, args): Promise<RunScraperResult> => {
		// 1. Create scrape job
		const jobId = await ctx.call(
			internal.functions.scrapers.mutations.createScrapeJob,
			{
				municipalityId: args.municipalityId,
				triggeredBy: args.triggeredBy,
				triggeredByUserId: args.triggeredByUserId,
			},
		);
		// 2. Get municipality config
		const municipality = await ctx.call(
			internal.functions.scrapers.queries.getMunicipalityForScraping,
			{ municipalityId: args.municipalityId },
		);
		if (!municipality) {
			await failScrapeJob(ctx, jobId, "Municipality not found");
			return { success: false, error: "Municipality not found" };
		}
		if (!municipality.meetingsPageUrl) {
			await failScrapeJob(ctx, jobId, "No meetings page URL configured");
			return { success: false, error: "No meetings page URL configured" };
		}
		// 3. Mark job as running
		await ctx.call(
			internal.functions.scrapers.mutations.updateScrapeJobStatus,
			{
				jobId,
				status: "running",
				startedAt: Date.now(),
			},
		);
		try {
			// 4. Select scraper
			const scraper =
				getScraper(municipality.platform) ||
				findScraperForUrl(municipality.meetingsPageUrl);
			if (!scraper) {
				throw new Error(
					`No scraper available for platform: ${municipality.platform}`,
				);
			}
			// 5. Build scraper config from municipality settings
			const scraperConfig = scraperConfigFromMunicipality(municipality);
			return await executeScrape(ctx, {
				municipalityId: args.municipalityId,
				jobId,
				scraper,
				scraperConfig,
				meetingsPageUrl: municipality.meetingsPageUrl,
			});
		} catch (error) {
			const errorMessage =
				error instanceof Error ? error.message : "Unknown error";
			// Update job as failed
			await failScrapeJob(ctx, jobId, errorMessage);
			// Update municipality status
			await ctx.call(
				internal.functions.scrapers.mutations.updateMunicipalityScrapeStatus,
				{
					municipalityId: args.municipalityId,
					status: "failed",
					error: errorMessage,
				},
			);
			return { success: false, error: errorMessage };
		}
	},
});
function detectValidationPlatform(
	sourceUrl: string,
	configuredPlatform?: Platform,
): Platform {
	if (configuredPlatform === "manual") {
		return "manual";
	}
	if (!sourceUrl) {
		return configuredPlatform ?? "generic";
	}
	return detectPlatform(sourceUrl);
}
// ═══════════════════════════════════════════════════════════════
// SCRAPE ALL DUE - Find and scrape all municipalities due
// ═══════════════════════════════════════════════════════════════
export const scrapeAllDue = privateTask({
	args: {
		limit: z.number().optional(),
	},
	handler: async (ctx, args): Promise<ScrapeAllDueResult> => {
		const limit = args.limit ?? 10;
		// Get municipalities due for scraping
		const dueMunicipalities = await ctx.call(
			internal.functions.scrapers.queries.getDueMunicipalities,
			{ limit },
		);
		if (dueMunicipalities.length === 0) {
			return { scheduled: 0, municipalities: [] };
		}
		// Schedule scraping with staggered timing (30 seconds apart)
		const scheduled: Array<{
			municipalityId: string;
			name: string;
		}> = [];
		for (let i = 0; i < dueMunicipalities.length; i++) {
			const municipality = dueMunicipalities[i];
			const delayMs = i * 30 * 1000; // 30 seconds between each
			await ctx.jobs.enqueue(
				delayMs,
				internal.functions.scrapers.actions.runScraper,
				{
					municipalityId: municipality._id,
					triggeredBy: "cron",
				},
			);
			scheduled.push({
				municipalityId: municipality._id,
				name: municipality.name,
			});
		}
		return {
			scheduled: scheduled.length,
			municipalities: scheduled,
		};
	},
});
// ═══════════════════════════════════════════════════════════════
// SCRAPE SINGLE - Manually trigger scrape for one municipality
// ═══════════════════════════════════════════════════════════════
export const scrapeSingle = privateTask({
	args: {
		municipalityId: entityId("municipalities"),
		userId: entityId("users").optional(),
	},
	handler: async (ctx, args): Promise<RunScraperResult> => {
		return await ctx.call(internal.functions.scrapers.actions.runScraper, {
			municipalityId: args.municipalityId,
			triggeredBy: "manual",
			triggeredByUserId: args.userId,
		});
	},
});
// ═══════════════════════════════════════════════════════════════
// VALIDATE SCRAPER - Run non-publishing diagnostics for an operator
// ═══════════════════════════════════════════════════════════════
export const validateScraper = defineTask({
	args: {
		municipalityId: entityId("municipalities").optional(),
		sourceUrl: z.string().optional(),
		platform: z
			.union([
				z.literal("granicus"),
				z.literal("civicplus"),
				z.literal("generic"),
				z.literal("manual"),
			])
			.optional(),
	},
	handler: async (ctx, args): Promise<ValidateScraperResult> => {
		const user = await ctx.call(
			internal.functions.users.queries.getCurrentInternal,
			{},
		);
		if (!user?.isAdmin) {
			throw new Error("Unauthorized: Admin access required");
		}
		const startedAt = Date.now();
		const municipality = args.municipalityId
			? await ctx.call(
					internal.functions.scrapers.queries.getMunicipalityForScraping,
					{ municipalityId: args.municipalityId },
				)
			: null;
		if (args.municipalityId && !municipality) {
			throw new Error("Municipality not found");
		}
		const sourceUrl =
			args.sourceUrl?.trim() || municipality?.meetingsPageUrl?.trim() || "";
		const configuredPlatform = args.platform ?? municipality?.platform;
		const detectedPlatform = detectValidationPlatform(
			sourceUrl,
			configuredPlatform,
		);
		// Operator overrides intentionally win so configured-vs-detected mismatches
		// are visible in the validation report.
		const scraper =
			sourceUrl && configuredPlatform !== "manual"
				? getScraper(configuredPlatform ?? detectedPlatform) ||
					findScraperForUrl(sourceUrl)
				: undefined;
		const selectedPlatform = scraper?.platform;
		const scraperFound = Boolean(scraper);
		const { scrapeSucceeded, meetings, errors, duplicateResults } =
			await collectValidationOutcome(ctx, {
				municipalityId: args.municipalityId,
				municipality,
				sourceUrl,
				configuredPlatform,
				detectedPlatform,
				scraper,
			});
		const completedAt = Date.now();
		const report = buildScraperValidationReport({
			now: completedAt,
			sourceUrl,
			configuredPlatform,
			detectedPlatform,
			selectedPlatform,
			scraperFound,
			scrapeSucceeded,
			meetings,
			errors,
			duplicateResults,
		});
		const runId = await ctx.call(
			internal.functions.scrapers.mutations.saveValidationRun,
			{
				municipalityId: args.municipalityId,
				sourceUrl,
				configuredPlatform,
				detectedPlatform,
				selectedPlatform,
				status: report.status,
				checks: report.checks,
				stats: report.stats,
				meetingSample: report.meetingSample,
				errors: report.errors,
				triggeredByUserId: user._id,
				createdAt: startedAt,
				completedAt,
				durationMs: completedAt - startedAt,
			},
		);
		return {
			success: report.status !== "failed",
			runId,
			municipalityId: args.municipalityId,
			sourceUrl,
			configuredPlatform,
			detectedPlatform,
			selectedPlatform,
			...report,
		};
	},
});
// ═══════════════════════════════════════════════════════════════
// BATCH RESCRAPE - Re-scrape municipalities matching filters
// ═══════════════════════════════════════════════════════════════
interface BatchRescrapeResult {
	scheduled: number;
	municipalities: Array<{
		municipalityId: string;
		name: string;
	}>;
}
export const batchRescrape = defineTask({
	args: {
		platform: z
			.union([
				z.literal("granicus"),
				z.literal("civicplus"),
				z.literal("generic"),
			])
			.optional(),
		state: z.string().optional(),
		failedOnly: z.boolean().optional(),
		limit: z.number().optional(),
	},
	handler: async (ctx, args): Promise<BatchRescrapeResult> => {
		const user = await ctx.call(
			internal.functions.users.queries.getCurrentInternal,
			{},
		);
		if (!user?.isAdmin) {
			throw new Error("Unauthorized: Admin access required");
		}
		// Get matching municipalities
		const municipalities = await ctx.call(
			internal.functions.scrapers.queries.getFilteredMunicipalities,
			{
				platform: args.platform,
				state: args.state,
				failedOnly: args.failedOnly,
				limit: args.limit ?? 50,
			},
		);
		if (municipalities.length === 0) {
			return { scheduled: 0, municipalities: [] };
		}
		// Schedule scrapes staggered 30 seconds apart
		const scheduled: Array<{
			municipalityId: string;
			name: string;
		}> = [];
		for (let i = 0; i < municipalities.length; i++) {
			const muni = municipalities[i];
			const delayMs = i * 30 * 1000;
			await ctx.jobs.enqueue(
				delayMs,
				internal.functions.scrapers.actions.runScraper,
				{
					municipalityId: muni._id,
					triggeredBy: "manual" as const,
					triggeredByUserId: user._id,
				},
			);
			scheduled.push({
				municipalityId: muni._id,
				name: muni.name,
			});
		}
		return { scheduled: scheduled.length, municipalities: scheduled };
	},
});
// ═══════════════════════════════════════════════════════════════
// TRIGGER SCRAPE ALL DUE - Admin wrapper for scrapeAllDue
// ═══════════════════════════════════════════════════════════════
export const triggerScrapeAllDue = defineTask({
	args: {
		limit: z.number().optional(),
	},
	handler: async (ctx, args): Promise<ScrapeAllDueResult> => {
		const user = await ctx.call(
			internal.functions.users.queries.getCurrentInternal,
			{},
		);
		if (!user?.isAdmin) {
			throw new Error("Unauthorized: Admin access required");
		}
		return await ctx.call(internal.functions.scrapers.actions.scrapeAllDue, {
			limit: args.limit ?? 20,
		});
	},
});
