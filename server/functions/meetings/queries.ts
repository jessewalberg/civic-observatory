import { z } from "zod";
import { entityId } from "../../id";
import { getCurrentUser } from "../../lib/auth";
import type { Id } from "../../model";
import { defineRead } from "../../procedure";
import { isCoveragePublic } from "../municipalities/coveragePublication";
import {
	toSafePublicMunicipality,
	withPublicCoverageBadge,
} from "../municipalities/publicCoverageBadge";
import { buildMunicipalityInvestigation } from "./investigation";
import {
	canReadInternalCoverage,
	getFinalSummaryForMeeting,
	getMeetingByLegacyId,
	getVisibleMunicipality,
} from "./meetingAccess";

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
// LIST BY MUNICIPALITY - With filters and pagination
// ═══════════════════════════════════════════════════════════════
export const listByMunicipality = defineRead({
	args: {
		municipalityId: entityId("municipalities"),
		meetingType: meetingTypeValidator.optional(),
		status: z
			.union([
				z.literal("pending"),
				z.literal("processing"),
				z.literal("summarized"),
				z.literal("failed"),
				z.literal("skipped"),
			])
			.optional(),
		startDate: z.number().optional(),
		endDate: z.number().optional(),
		limit: z.number().optional(),
		cursor: z.string().optional(),
	},
	handler: async (ctx, args) => {
		const municipality = await getVisibleMunicipality(ctx, args.municipalityId);
		if (!municipality) {
			return {
				meetings: [],
				nextCursor: null,
				hasMore: false,
				totalCount: 0,
			};
		}
		const limit = args.limit ?? 10;
		// Get meetings for this municipality, ordered by date descending
		let meetings = await ctx.data
			.select("meetings")
			.orderBy(["municipalityId", "meetingDate", "_creationTime", "_id"])
			.where("municipalityId", "=", args.municipalityId)
			.direction("desc")
			.all();
		// Apply filters
		if (args.meetingType) {
			meetings = meetings.filter((m) => m.meetingType === args.meetingType);
		}
		if (args.status) {
			meetings = meetings.filter((m) => m.status === args.status);
		}
		if (args.startDate) {
			const startDate = args.startDate;
			meetings = meetings.filter((m) => m.meetingDate >= startDate);
		}
		if (args.endDate) {
			const endDate = args.endDate;
			meetings = meetings.filter((m) => m.meetingDate <= endDate);
		}
		// Handle cursor-based pagination
		let startIndex = 0;
		if (args.cursor) {
			const cursorIndex = meetings.findIndex((m) => m._id === args.cursor);
			if (cursorIndex !== -1) {
				startIndex = cursorIndex + 1;
			}
		}
		// Get page of meetings
		const pageMeetings = meetings.slice(startIndex, startIndex + limit);
		const hasMore = startIndex + limit < meetings.length;
		const nextCursor = hasMore
			? pageMeetings[pageMeetings.length - 1]?._id
			: null;
		// Get summaries for these meetings
		const meetingsWithSummaries = await Promise.all(
			pageMeetings.map(async (meeting) => {
				const summary = await getFinalSummaryForMeeting(ctx, meeting._id);
				return { ...meeting, summary };
			}),
		);
		return {
			meetings: meetingsWithSummaries,
			municipalityCoverageBadge: municipality.coverageBadge,
			nextCursor,
			hasMore,
			totalCount: meetings.length,
		};
	},
});
export const listRecentSummariesByMunicipality = defineRead({
	args: { municipalityId: entityId("municipalities") },
	handler: async (ctx, args) => {
		const municipality = await getVisibleMunicipality(ctx, args.municipalityId);
		if (!municipality) return [];
		const recentSummaries: Array<{
			_id: Id<"meetings">;
			slug?: string;
			title: string;
			meetingDate: number;
			executiveSummary: string;
		}> = [];
		let cursor: string | null = null;
		while (recentSummaries.length < 20) {
			const page = await ctx.data
				.select("meetings")
				.orderBy(["municipalityId", "meetingDate", "_creationTime", "_id"])
				.where("municipalityId", "=", args.municipalityId)
				.direction("desc")
				.page({ numItems: 20, cursor });
			for (const meeting of page.page) {
				if (meeting.status !== "summarized") continue;
				const summary = await getFinalSummaryForMeeting(ctx, meeting._id);
				if (!summary?.executiveSummary?.trim()) continue;
				recentSummaries.push({
					_id: meeting._id,
					slug: meeting.slug,
					title: meeting.title,
					meetingDate: meeting.meetingDate,
					executiveSummary: summary.executiveSummary,
				});
				if (recentSummaries.length === 20) break;
			}
			if (page.isDone) break;
			cursor = page.continueCursor;
		}
		return recentSummaries;
	},
});
// ═══════════════════════════════════════════════════════════════
// GET - Single meeting by ID
// ═══════════════════════════════════════════════════════════════
export const get = defineRead({
	args: {
		id: entityId("meetings"),
	},
	handler: async (ctx, args) => {
		const meeting = await ctx.data.find(args.id);
		if (!meeting) return null;
		const municipality = await getVisibleMunicipality(
			ctx,
			meeting.municipalityId,
		);
		return municipality ? meeting : null;
	},
});
// ═══════════════════════════════════════════════════════════════
// GET WITH SUMMARY - Meeting with its summary
// ═══════════════════════════════════════════════════════════════
export const getWithSummary = defineRead({
	args: {
		id: entityId("meetings"),
	},
	handler: async (ctx, args) => {
		const meeting = await ctx.data.find(args.id);
		if (!meeting) return null;
		const municipality = await getVisibleMunicipality(
			ctx,
			meeting.municipalityId,
		);
		if (!municipality) return null;
		const summary = await getFinalSummaryForMeeting(ctx, args.id);
		return {
			...meeting,
			summary,
			municipality,
		};
	},
});
export const getWithSummaryByIdentifier = defineRead({
	args: {
		identifier: z.string(),
	},
	handler: async (ctx, args) => {
		const bySlug = await ctx.data
			.select("meetings")
			.orderBy(["slug", "_creationTime", "_id"])
			.where("slug", "=", args.identifier)
			.one();
		const meeting =
			bySlug ?? (await getMeetingByLegacyId(ctx, args.identifier));
		if (!meeting) return null;
		const municipality = await getVisibleMunicipality(
			ctx,
			meeting.municipalityId,
		);
		if (!municipality) return null;
		const summary = await getFinalSummaryForMeeting(ctx, meeting._id);
		return {
			...meeting,
			summary,
			municipality,
		};
	},
});
// ═══════════════════════════════════════════════════════════════
// LIST SITEMAP ENTRIES - Lightweight URLs for /sitemap.xml
// ═══════════════════════════════════════════════════════════════
export const listSitemapEntries = defineRead({
	args: {},
	handler: async (ctx) => {
		const publishedByStatus = await ctx.data
			.select("municipalities")
			.orderBy(["coverageStatus", "_creationTime", "_id"])
			.where("coverageStatus", "=", "published")
			.all();
		const activeMunicipalities = await ctx.data
			.select("municipalities")
			.orderBy(["isActive", "_creationTime", "_id"])
			.where("isActive", "=", true)
			.all();
		const legacyPublished = activeMunicipalities.filter(
			(municipality) =>
				!municipality.coverageStatus && isCoveragePublic(municipality),
		);
		const municipalityById = new Map<
			Id<"municipalities">,
			(typeof publishedByStatus)[number]
		>();
		for (const municipality of [...publishedByStatus, ...legacyPublished]) {
			municipalityById.set(municipality._id, municipality);
		}
		const municipalities: Array<{
			_id: Id<"municipalities">;
			slug?: string;
			name: string;
			lastmod: number;
		}> = [];
		const meetings: Array<{
			_id: Id<"meetings">;
			slug?: string;
			lastmod: number;
		}> = [];
		for (const municipality of municipalityById.values()) {
			const meetingRows = await ctx.data
				.select("meetings")
				.orderBy(["municipalityId", "meetingDate", "_creationTime", "_id"])
				.where("municipalityId", "=", municipality._id)
				.all();
			let municipalityLastmod = municipality.updatedAt;
			if (municipality.coverageStatusUpdatedAt) {
				municipalityLastmod = Math.max(
					municipalityLastmod,
					municipality.coverageStatusUpdatedAt,
				);
			}
			for (const meeting of meetingRows) {
				if (meeting.status !== "summarized") continue;
				const summary = await getFinalSummaryForMeeting(ctx, meeting._id);
				if (!summary?.executiveSummary?.trim()) continue;
				meetings.push({
					_id: meeting._id,
					slug: meeting.slug,
					lastmod: summary.createdAt,
				});
				municipalityLastmod = Math.max(municipalityLastmod, summary.createdAt);
			}
			municipalities.push({
				_id: municipality._id,
				slug: municipality.slug,
				name: municipality.name,
				lastmod: municipalityLastmod,
			});
		}
		return { municipalities, meetings };
	},
});
// ═══════════════════════════════════════════════════════════════
// GET RECENT - Recent meetings across all municipalities
// ═══════════════════════════════════════════════════════════════
export const getRecent = defineRead({
	args: {
		limit: z.number().optional(),
		summarizedOnly: z.boolean().optional(),
	},
	handler: async (ctx, args) => {
		const limit = args.limit ?? 10;
		let meetings = await ctx.data
			.select("meetings")
			.orderBy(["meetingDate", "_creationTime", "_id"])
			.direction("desc")
			.all();
		// Filter to summarized only if requested
		if (args.summarizedOnly) {
			meetings = meetings.filter((m) => m.status === "summarized");
		}
		// Get summaries and municipalities
		const meetingsWithDetails = await Promise.all(
			meetings.map(async (meeting) => {
				const [summary, municipality] = await Promise.all([
					getFinalSummaryForMeeting(ctx, meeting._id),
					ctx.data.find(meeting.municipalityId),
				]);
				return { ...meeting, summary, municipality };
			}),
		);
		const includeInternal = await canReadInternalCoverage(ctx);
		return meetingsWithDetails
			.filter(({ municipality }) =>
				municipality
					? includeInternal || isCoveragePublic(municipality)
					: false,
			)
			.slice(0, limit)
			.map(({ municipality, ...meeting }) => ({
				...meeting,
				municipality:
					municipality && includeInternal
						? withPublicCoverageBadge(municipality)
						: municipality
							? toSafePublicMunicipality(municipality)
							: null,
			}));
	},
});
// ═══════════════════════════════════════════════════════════════
// COUNT BY MUNICIPALITY - Get meeting count for a municipality
// ═══════════════════════════════════════════════════════════════
export const countByMunicipality = defineRead({
	args: {
		municipalityId: entityId("municipalities"),
	},
	handler: async (ctx, args) => {
		const municipality = await getVisibleMunicipality(ctx, args.municipalityId);
		if (!municipality) return 0;
		const meetings = await ctx.data
			.select("meetings")
			.orderBy(["municipalityId", "_creationTime", "_id"])
			.where("municipalityId", "=", args.municipalityId)
			.all();
		return meetings.length;
	},
});
// ═══════════════════════════════════════════════════════════════
// GET MEETING TYPES - Distinct meeting types for a municipality
// ═══════════════════════════════════════════════════════════════
export const getMeetingTypes = defineRead({
	args: {
		municipalityId: entityId("municipalities"),
	},
	handler: async (ctx, args) => {
		const municipality = await getVisibleMunicipality(ctx, args.municipalityId);
		if (!municipality) return [];
		const meetings = await ctx.data
			.select("meetings")
			.orderBy(["municipalityId", "_creationTime", "_id"])
			.where("municipalityId", "=", args.municipalityId)
			.all();
		const types = new Set(meetings.map((m) => m.meetingType));
		return Array.from(types);
	},
});
// ═══════════════════════════════════════════════════════════════
// FIND BY SOURCE URL - Check for duplicate scraped content
// ═══════════════════════════════════════════════════════════════
export const findBySourceUrl = defineRead({
	args: {
		sourceUrl: z.string(),
		municipalityId: entityId("municipalities").optional(),
	},
	handler: async (ctx, args) => {
		// Get all meetings and filter by sourceUrl
		// Note: Could add an index on sourceUrl if this query is slow
		let meetings = await ctx.data.select("meetings").all();
		meetings = meetings.filter((m) => m.sourceUrl === args.sourceUrl);
		if (args.municipalityId) {
			meetings = meetings.filter(
				(m) => m.municipalityId === args.municipalityId,
			);
		}
		return meetings[0] ?? null;
	},
});
// ═══════════════════════════════════════════════════════════════
// FIND BY CONTENT HASH - Check for duplicate content
// ═══════════════════════════════════════════════════════════════
export const findByContentHash = defineRead({
	args: {
		contentHash: z.string(),
		municipalityId: entityId("municipalities").optional(),
	},
	handler: async (ctx, args) => {
		// Use the content hash index
		const meetings = await ctx.data
			.select("meetings")
			.orderBy(["contentHash", "_creationTime", "_id"])
			.where("contentHash", "=", args.contentHash)
			.all();
		if (args.municipalityId) {
			const filtered = meetings.filter(
				(m) => m.municipalityId === args.municipalityId,
			);
			return filtered[0] ?? null;
		}
		return meetings[0] ?? null;
	},
});
// ═══════════════════════════════════════════════════════════════
// LIST PENDING - Meetings awaiting processing
// ═══════════════════════════════════════════════════════════════
export const listPending = defineRead({
	args: {
		limit: z.number().optional(),
	},
	handler: async (ctx, args) => {
		const limit = args.limit ?? 50;
		const meetings = await ctx.data
			.select("meetings")
			.orderBy(["status", "_creationTime", "_id"])
			.where("status", "=", "pending")
			.direction("asc")
			.limit(limit);
		return meetings;
	},
});
// ═══════════════════════════════════════════════════════════════
// ADMIN INVESTIGATE MUNICIPALITY - Coverage + requeue diagnostics
// ═══════════════════════════════════════════════════════════════
export const adminInvestigateMunicipality = defineRead({
	args: {
		municipalityId: entityId("municipalities"),
		sampleLimit: z.number().optional(),
		staleProcessingMinutes: z.number().optional(),
	},
	handler: async (ctx, args) => {
		const staleMinutes = Math.max(
			1,
			Math.min(args.staleProcessingMinutes ?? 10, 24 * 60),
		);
		const staleProcessingCutoffMs = Date.now() - staleMinutes * 60 * 1000;
		const caller = await getCurrentUser(ctx);
		if (!caller?.isAdmin) {
			return null;
		}
		const municipality = await ctx.data.find(args.municipalityId);
		if (!municipality) {
			return null;
		}
		const sampleLimit = Math.max(1, Math.min(args.sampleLimit ?? 30, 200));
		return await buildMunicipalityInvestigation(ctx, {
			municipalityId: args.municipalityId,
			municipality,
			sampleLimit,
			staleMinutes,
			staleProcessingCutoffMs,
		});
	},
});
