import { z } from "zod";
import { sql } from "../../database";
import { requireAdmin } from "../../lib/auth";
import { createMeetingSlug, createMunicipalitySlug } from "../../lib/seoSlugs";
import type { Doc, Id } from "../../model";
import type { ServiceContext } from "../../procedure";

// ═══════════════════════════════════════════════════════════════
// Helper: Generate content hash
// ═══════════════════════════════════════════════════════════════
// Status validator
export const statusValidator = z.union([
	z.literal("pending"),
	z.literal("processing"),
	z.literal("summarized"),
	z.literal("failed"),
	z.literal("skipped"),
]);
export async function generateContentHash(content: string): Promise<string> {
	// Simple hash for now - normalize whitespace and create basic hash
	const normalized = content.trim().replace(/\s+/g, " ").toLowerCase();
	// Simple string hash (in production, use crypto.subtle.digest)
	let hash = 0;
	for (let i = 0; i < normalized.length; i++) {
		const char = normalized.charCodeAt(i);
		hash = (hash << 5) - hash + char;
		hash = hash & hash; // Convert to 32bit integer
	}
	return `hash_${Math.abs(hash).toString(16)}`;
}
export async function createUniqueMeetingSlug(
	ctx: ServiceContext,
	{
		municipality,
		title,
		meetingDate,
		currentId,
	}: {
		municipality: Doc<"municipalities">;
		title: string;
		meetingDate: number;
		currentId?: Id<"meetings">;
	},
): Promise<string> {
	const municipalitySlug =
		municipality.slug ??
		createMunicipalitySlug({
			name: municipality.name,
			state: municipality.state,
		});
	const baseSlug = createMeetingSlug({
		municipalitySlug,
		title,
		meetingDate,
	});
	let candidate = baseSlug;
	let suffix = 2;
	while (true) {
		const existing = await ctx.data
			.select("meetings")
			.orderBy(["slug", "_creationTime", "_id"])
			.where("slug", "=", candidate)
			.one();
		if (!existing || existing._id === currentId) {
			return candidate;
		}
		candidate = `${baseSlug}-${suffix}`;
		suffix++;
	}
}
// ═══════════════════════════════════════════════════════════════
// Helper: Get start of current month
// ═══════════════════════════════════════════════════════════════
export function getMonthStart(): number {
	const now = new Date();
	return new Date(now.getFullYear(), now.getMonth(), 1).getTime();
}
export async function requireAdminUser(ctx: ServiceContext) {
	// Identity-first admin check via the shared bridge.
	return await requireAdmin(ctx, "Admin access required");
}
export function isRequeueStatus(
	status: "pending" | "processing" | "summarized" | "failed" | "skipped",
) {
	return status === "failed" || status === "skipped";
}
export function summarizeArgsForMeeting(
	meetingId: Id<"meetings">,
	meetingDate: number,
) {
	return {
		meetingId,
		kind: meetingDate > Date.now() ? "agenda_preview" : "summary",
	} as const;
}
export async function getFinalSummaryForMeeting(
	ctx: ServiceContext,
	meetingId: Id<"meetings">,
) {
	const summaries = await ctx.data
		.select("summaries")
		.orderBy(["meetingId", "_creationTime", "_id"])
		.where("meetingId", "=", meetingId)
		.all();
	return summaries.find((summary) => (summary.kind ?? "summary") === "summary");
}
export async function recordMeetingUploadUsage(
	ctx: ServiceContext,
	userId: Id<"users">,
) {
	const windowStart = getMonthStart();
	const existingUsage = await ctx.data
		.select("usageRecords")
		.orderBy([
			"userId",
			"action",
			"windowType",
			"windowStart",
			"_creationTime",
			"_id",
		])
		.where("userId", "=", userId)
		.where("action", "=", "meeting_upload")
		.where("windowType", "=", "month")
		.where("windowStart", "=", windowStart)
		.one();
	if (existingUsage) {
		await ctx.data.update(existingUsage._id, {
			count: existingUsage.count + 1,
		});
	} else {
		await ctx.data.add("usageRecords", {
			userId,
			action: "meeting_upload",
			windowType: "month",
			windowStart,
			count: 1,
		});
	}
}

export async function assertNoDuplicateContent(
	ctx: ServiceContext,
	contentHash: string,
	municipalityId: Id<"municipalities">,
) {
	const existing = await ctx.data
		.select("meetings")
		.orderBy(["contentHash", "_creationTime", "_id"])
		.where("contentHash", "=", contentHash)
		.one();
	if (existing && existing.municipalityId === municipalityId) {
		throw new Error("A meeting with this content already exists");
	}
}

// Returns a "skipped" result when the scraped meeting already exists.
export async function findScrapeDuplicate(
	ctx: ServiceContext,
	args: {
		municipalityId: Id<"municipalities">;
		sourceUrl: string;
		contentHash?: string;
	},
) {
	// Check for existing meeting with same source URL
	const existingByUrl = await ctx.data
		.select("meetings")
		.where(sql.eq(sql.column("sourceUrl"), args.sourceUrl))
		.one();
	if (existingByUrl) {
		// Already exists, skip
		return {
			status: "skipped" as const,
			reason: "duplicate_url",
			meetingId: existingByUrl._id,
		};
	}
	// Check for duplicate content hash
	if (args.contentHash) {
		const existingByHash = await ctx.data
			.select("meetings")
			.orderBy(["contentHash", "_creationTime", "_id"])
			.where("contentHash", "=", args.contentHash)
			.one();
		if (
			existingByHash &&
			existingByHash.municipalityId === args.municipalityId
		) {
			return {
				status: "skipped" as const,
				reason: "duplicate_content",
				meetingId: existingByHash._id,
			};
		}
	}
	return null;
}
