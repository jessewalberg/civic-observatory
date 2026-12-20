import { z } from "zod";
import { internal } from "../../api";
import { sql } from "../../database";
import { entityId } from "../../id";
import { getCurrentUser } from "../../lib/auth";
import type { Id } from "../../model";
import { defineWrite, privateWrite } from "../../procedure";
import {
	collectRequeueCandidates,
	type RequeueFailure,
	requeueSelected,
	requeueStuck,
} from "./bulkRequeue";
import {
	assertNoDuplicateContent,
	createUniqueMeetingSlug,
	findScrapeDuplicate,
	generateContentHash,
	getFinalSummaryForMeeting,
	recordMeetingUploadUsage,
	requireAdminUser,
	statusValidator,
	summarizeArgsForMeeting,
} from "./mutationHelpers";
import {
	hasAnySourceFor,
	type RepairCounter,
	repairMeeting,
} from "./repairMeeting";

// Meeting type validator
const meetingTypeValidator = z.union([
	z.literal("city_council"),
	z.literal("school_board"),
	z.literal("planning_commission"),
	z.literal("zoning_board"),
	z.literal("budget_committee"),
	z.literal("other"),
]);
// ═══════════════════════════════════════════════════════════════
// CREATE - New meeting from user upload
// ═══════════════════════════════════════════════════════════════
export const create = defineWrite({
	args: {
		municipalityId: entityId("municipalities"),
		title: z.string(),
		meetingType: meetingTypeValidator,
		meetingDate: z.number(),
		rawContent: z.string().optional(),
		documentId: entityId("_storage").optional(),
		sourceUrl: z.string().optional(),
	},
	handler: async (ctx, args) => {
		const user = await getCurrentUser(ctx);
		if (!user) {
			throw new Error("User not found. Please sign in.");
		}
		// Verify municipality exists
		const municipality = await ctx.data.find(args.municipalityId);
		if (!municipality) {
			throw new Error("Municipality not found");
		}
		if (args.documentId) {
			const document = await ctx.env.DB.prepare(
				"SELECT owner_id FROM documents WHERE id=?",
			)
				.bind(args.documentId)
				.first<{
					owner_id: string;
				}>();
			if (!document || document.owner_id !== ctx.identity?.subject)
				throw new Error("Document does not belong to the current account");
		}
		// Generate content hash if we have content
		let contentHash: string | undefined;
		if (args.rawContent) {
			// Simple hash - in production, use crypto.subtle.digest
			contentHash = await generateContentHash(args.rawContent);
		}
		// Check for duplicate content
		if (contentHash) {
			await assertNoDuplicateContent(ctx, contentHash, args.municipalityId);
		}
		const now = Date.now();
		const slug = await createUniqueMeetingSlug(ctx, {
			municipality,
			title: args.title,
			meetingDate: args.meetingDate,
		});
		// Create the meeting
		const meetingId = await ctx.data.add("meetings", {
			municipalityId: args.municipalityId,
			title: args.title,
			slug,
			meetingType: args.meetingType,
			meetingDate: args.meetingDate,
			sourceUrl: args.sourceUrl,
			sourceType: "uploaded",
			rawContent: args.rawContent,
			documentId: args.documentId,
			contentHash,
			status: "pending",
			processingAttempts: 0,
			uploadedByUserId: user._id,
			createdAt: now,
			updatedAt: now,
		});
		// Record usage (monthly window for uploads)
		await recordMeetingUploadUsage(ctx, user._id);
		const hasContentSource = Boolean(
			args.rawContent?.trim() || args.documentId || args.sourceUrl?.trim(),
		);
		if (args.meetingDate <= now || hasContentSource) {
			await ctx.jobs.enqueue(
				0,
				internal.functions.ai.summarize.summarizeMeeting,
				summarizeArgsForMeeting(meetingId, args.meetingDate),
			);
		}
		return meetingId;
	},
});
// ═══════════════════════════════════════════════════════════════
// UPDATE STATUS - Change processing status
// ═══════════════════════════════════════════════════════════════
// Backend-only (no client callers): a public mutation here let any client
// pipeline calls it server-side; clients use the admin-gated requeue path.
export const updateStatus = privateWrite({
	args: {
		meetingId: entityId("meetings"),
		status: statusValidator,
		processingError: z.string().optional(),
	},
	handler: async (ctx, args) => {
		const meeting = await ctx.data.find(args.meetingId);
		if (!meeting) {
			throw new Error("Meeting not found");
		}
		const updates: Record<string, unknown> = {
			status: args.status,
			updatedAt: Date.now(),
		};
		if (args.processingError !== undefined) {
			updates.processingError = args.processingError;
		}
		// Increment processing attempts if moving to processing
		if (args.status === "processing") {
			updates.processingAttempts = (meeting.processingAttempts ?? 0) + 1;
		}
		await ctx.data.update(args.meetingId, updates);
		// Re-queue processing when a meeting is moved back to pending (past meetings only).
		if (args.status === "pending" && meeting.meetingDate <= Date.now()) {
			await ctx.jobs.enqueue(
				0,
				internal.functions.ai.summarize.summarizeMeeting,
				{
					meetingId: args.meetingId,
				},
			);
		}
	},
});
// ═══════════════════════════════════════════════════════════════
// CREATE FROM SCRAPE - Internal, from scraper
// ═══════════════════════════════════════════════════════════════
export const createFromScrape = privateWrite({
	args: {
		municipalityId: entityId("municipalities"),
		title: z.string(),
		meetingType: meetingTypeValidator,
		meetingDate: z.number(),
		sourceUrl: z.string(),
		rawContent: z.string().optional(),
		contentHash: z.string().optional(),
		scrapeJobId: entityId("scrapeJobs"),
	},
	handler: async (ctx, args) => {
		const duplicate = await findScrapeDuplicate(ctx, args);
		if (duplicate) return duplicate;
		const now = Date.now();
		const municipality = await ctx.data.find(args.municipalityId);
		if (!municipality) {
			throw new Error("Municipality not found");
		}
		const slug = await createUniqueMeetingSlug(ctx, {
			municipality,
			title: args.title,
			meetingDate: args.meetingDate,
		});
		// Create the meeting
		const meetingId = await ctx.data.add("meetings", {
			municipalityId: args.municipalityId,
			title: args.title,
			slug,
			meetingType: args.meetingType,
			meetingDate: args.meetingDate,
			sourceUrl: args.sourceUrl,
			sourceType: "scraped",
			rawContent: args.rawContent,
			contentHash: args.contentHash,
			status: "pending",
			processingAttempts: 0,
			scrapeJobId: args.scrapeJobId,
			createdAt: now,
			updatedAt: now,
		});
		return { status: "created" as const, meetingId };
	},
});
// ═══════════════════════════════════════════════════════════════
// DELETE - Remove a meeting (admin only)
// ═══════════════════════════════════════════════════════════════
export const remove = defineWrite({
	args: {
		meetingId: entityId("meetings"),
	},
	handler: async (ctx, args) => {
		const user = await getCurrentUser(ctx);
		if (!user) {
			throw new Error("User not found. Please sign in.");
		}
		// Check admin status
		if (!user.isAdmin) {
			throw new Error("Only administrators can delete meetings");
		}
		const meeting = await ctx.data.find(args.meetingId);
		if (!meeting) {
			throw new Error("Meeting not found");
		}
		// Delete associated summaries
		const summaries = await ctx.data
			.select("summaries")
			.orderBy(["meetingId", "_creationTime", "_id"])
			.where("meetingId", "=", args.meetingId)
			.all();
		for (const summary of summaries) {
			await ctx.data.remove(summary._id);
		}
		// Delete associated alerts
		const alerts = await ctx.data
			.select("alerts")
			.where(sql.eq(sql.column("meetingId"), args.meetingId))
			.all();
		for (const alert of alerts) {
			await ctx.data.remove(alert._id);
		}
		// Delete the meeting
		await ctx.data.remove(args.meetingId);
		return { success: true };
	},
});
// ═══════════════════════════════════════════════════════════════
// RETRY PROCESSING - Retry a failed meeting
// ═══════════════════════════════════════════════════════════════
export const retryProcessing = defineWrite({
	args: {
		meetingId: entityId("meetings"),
	},
	handler: async (ctx, args) => {
		// Get user
		const user = await getCurrentUser(ctx);
		if (!user) {
			throw new Error("User not found. Please sign in.");
		}
		const meeting = await ctx.data.find(args.meetingId);
		if (!meeting) {
			throw new Error("Meeting not found");
		}
		// Only retry failed meetings
		if (meeting.status !== "failed") {
			throw new Error("Can only retry failed meetings");
		}
		// Check if user uploaded this meeting or is admin
		if (meeting.uploadedByUserId !== user._id && !user.isAdmin) {
			throw new Error("You can only retry your own uploads");
		}
		// Reset to pending
		await ctx.data.update(args.meetingId, {
			status: "pending",
			processingError: undefined,
			updatedAt: Date.now(),
		});
		// Schedule AI summarization
		await ctx.jobs.enqueue(
			0,
			internal.functions.ai.summarize.summarizeMeeting,
			summarizeArgsForMeeting(args.meetingId, meeting.meetingDate),
		);
		return { success: true };
	},
});
// ═══════════════════════════════════════════════════════════════
// ADMIN REQUEUE MEETING - Requeue one meeting for summarization
// ═══════════════════════════════════════════════════════════════
export const adminRequeueMeeting = defineWrite({
	args: {
		meetingId: entityId("meetings"),
	},
	handler: async (ctx, args) => {
		await requireAdminUser(ctx);
		const meeting = await ctx.data.find(args.meetingId);
		if (!meeting) {
			throw new Error("Meeting not found");
		}
		const existingSummary = await getFinalSummaryForMeeting(
			ctx,
			args.meetingId,
		);
		if (existingSummary) {
			throw new Error("Meeting already has a summary");
		}
		if (!hasAnySourceFor(meeting)) {
			throw new Error("Meeting has no available content source");
		}
		await ctx.data.update(args.meetingId, {
			status: "pending",
			processingError: undefined,
			updatedAt: Date.now(),
		});
		await ctx.jobs.enqueue(
			0,
			internal.functions.ai.summarize.summarizeMeeting,
			summarizeArgsForMeeting(args.meetingId, meeting.meetingDate),
		);
		return { success: true };
	},
});
// ═══════════════════════════════════════════════════════════════
// ADMIN REQUEUE MUNICIPALITY CANDIDATES - Bulk requeue
// ═══════════════════════════════════════════════════════════════
export const adminRequeueMunicipalityCandidates = defineWrite({
	args: {
		municipalityId: entityId("municipalities"),
		limit: z.number().optional(),
		dryRun: z.boolean().optional(),
	},
	handler: async (ctx, args) => {
		await requireAdminUser(ctx);
		const municipality = await ctx.data.find(args.municipalityId);
		if (!municipality) {
			throw new Error("Municipality not found");
		}
		const limit = Math.max(1, Math.min(args.limit ?? 100, 500));
		const dryRun = args.dryRun === true;
		const meetings = await ctx.data
			.select("meetings")
			.orderBy(["municipalityId", "meetingDate", "_creationTime", "_id"])
			.where("municipalityId", "=", args.municipalityId)
			.direction("desc")
			.all();
		const candidates = await collectRequeueCandidates(
			ctx,
			municipality,
			meetings,
		);
		const selected = candidates.slice(0, limit);
		const { requeuedCount, failures } = dryRun
			? { requeuedCount: 0, failures: [] as RequeueFailure[] }
			: await requeueSelected(ctx, selected);
		return {
			dryRun,
			scannedMeetings: meetings.length,
			totalCandidates: candidates.length,
			selectedCount: selected.length,
			requeuedCount: dryRun ? 0 : requeuedCount,
			failedCount: dryRun ? 0 : failures.length,
			partial: !dryRun && failures.length > 0,
			failures: failures.slice(0, 25),
			preview: selected.slice(0, 25).map((meeting) => ({
				id: meeting._id,
				title: meeting.title,
				status: meeting.status,
				meetingDate: meeting.meetingDate,
				sourceUrl: meeting.sourceUrl ?? null,
				processingError: meeting.processingError ?? null,
			})),
		};
	},
});
// ═══════════════════════════════════════════════════════════════
// ADMIN UNSTICK MUNICIPALITY PROCESSING - Reset stuck processing rows
// ═══════════════════════════════════════════════════════════════
export const adminUnstickMunicipalityProcessing = defineWrite({
	args: {
		municipalityId: entityId("municipalities"),
		olderThanMinutes: z.number().optional(),
		limit: z.number().optional(),
	},
	handler: async (ctx, args) => {
		await requireAdminUser(ctx);
		const municipality = await ctx.data.find(args.municipalityId);
		if (!municipality) {
			throw new Error("Municipality not found");
		}
		const limit = Math.max(1, Math.min(args.limit ?? 500, 1000));
		const olderThanMinutes = Math.max(
			0,
			Math.min(args.olderThanMinutes ?? 10, 7 * 24 * 60),
		);
		const cutoff = Date.now() - olderThanMinutes * 60 * 1000;
		const meetings = await ctx.data
			.select("meetings")
			.orderBy(["municipalityId", "meetingDate", "_creationTime", "_id"])
			.where("municipalityId", "=", args.municipalityId)
			.direction("desc")
			.all();
		const processing = meetings.filter((m) => m.status === "processing");
		const selected = processing
			.filter((m) => (m.updatedAt ?? m.createdAt) <= cutoff)
			.slice(0, limit);
		const { requeued, failures } = await requeueStuck(ctx, selected);
		return {
			processingCount: processing.length,
			selectedCount: selected.length,
			requeuedCount: requeued,
			failedCount: failures.length,
			olderThanMinutes,
			preview: selected.slice(0, 25).map((m) => ({
				id: m._id,
				title: m.title,
				status: m.status,
				updatedAt: m.updatedAt ?? m.createdAt,
				processingError: m.processingError ?? null,
			})),
			failures: failures.slice(0, 25),
		};
	},
});
// ═══════════════════════════════════════════════════════════════
// ADMIN REPAIR MUNICIPALITY DATA - Normalize statuses + requeue
// ═══════════════════════════════════════════════════════════════
export const adminRepairMunicipalityData = defineWrite({
	args: {
		municipalityId: entityId("municipalities"),
		staleProcessingMinutes: z.number().optional(),
		limit: z.number().optional(),
	},
	handler: async (ctx, args) => {
		await requireAdminUser(ctx);
		const municipality = await ctx.data.find(args.municipalityId);
		if (!municipality) {
			throw new Error("Municipality not found");
		}
		const limit = Math.max(1, Math.min(args.limit ?? 1000, 2000));
		const staleMinutes = Math.max(
			0,
			Math.min(args.staleProcessingMinutes ?? 10, 7 * 24 * 60),
		);
		const cutoff = Date.now() - staleMinutes * 60 * 1000;
		const meetings = await ctx.data
			.select("meetings")
			.orderBy(["municipalityId", "meetingDate", "_creationTime", "_id"])
			.where("municipalityId", "=", args.municipalityId)
			.direction("desc")
			.limit(limit);
		const counts: Record<RepairCounter, number> = {
			normalizedToSummarized: 0,
			resetStaleProcessing: 0,
			repairedInvalidSummarized: 0,
			requeuedFailedOrSkipped: 0,
			ensuredPendingQueued: 0,
			skippedNoSource: 0,
		};
		const failures: Array<{
			id: Id<"meetings">;
			title: string;
			error: string;
		}> = [];
		for (const meeting of meetings) {
			try {
				const outcome = await repairMeeting(ctx, meeting, cutoff);
				if (outcome) counts[outcome]++;
			} catch (error) {
				failures.push({
					id: meeting._id,
					title: meeting.title,
					error: error instanceof Error ? error.message : "Unknown error",
				});
			}
		}
		return {
			municipalityId: args.municipalityId,
			scanned: meetings.length,
			staleProcessingMinutes: staleMinutes,
			normalizedToSummarized: counts.normalizedToSummarized,
			repairedInvalidSummarized: counts.repairedInvalidSummarized,
			resetStaleProcessing: counts.resetStaleProcessing,
			requeuedFailedOrSkipped: counts.requeuedFailedOrSkipped,
			ensuredPendingQueued: counts.ensuredPendingQueued,
			skippedNoSource: counts.skippedNoSource,
			failedCount: failures.length,
			failures: failures.slice(0, 25),
		};
	},
});
