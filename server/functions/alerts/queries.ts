import { z } from "zod";
import { sql } from "../../database";
import { entityId } from "../../id";
import { getCurrentUser } from "../../lib/auth";
import type { Doc } from "../../model";
import { defineRead, privateRead } from "../../procedure";
import { isCoveragePublic } from "../municipalities/coveragePublication";
import { readDeliveryHealth } from "./deliveryHealth";

// ═══════════════════════════════════════════════════════════════
// GET BY ID - Get a single alert with full details
// ═══════════════════════════════════════════════════════════════
export const getById = defineRead({
	args: {
		alertId: entityId("alerts"),
	},
	handler: async (ctx, args) => {
		const user = await getCurrentUser(ctx);
		if (!user) return null;
		const alert = await ctx.data.find(args.alertId);
		if (!alert) return null;
		if (alert.userId !== user._id) return null;
		// Get related data
		const [meeting, summary, subscription] = await Promise.all([
			ctx.data.find(alert.meetingId),
			ctx.data.find(alert.summaryId),
			ctx.data.find(alert.subscriptionId),
		]);
		let municipality = null;
		if (meeting) {
			municipality = await ctx.data.find(meeting.municipalityId);
		}
		return {
			...alert,
			meeting: meeting
				? {
						_id: meeting._id,
						title: meeting.title,
						meetingType: meeting.meetingType,
						meetingDate: meeting.meetingDate,
					}
				: null,
			summary: summary
				? {
						_id: summary._id,
						executiveSummary: summary.executiveSummary,
						topics: summary.topics,
					}
				: null,
			subscription: subscription
				? {
						_id: subscription._id,
						alertFrequency: subscription.alertFrequency,
					}
				: null,
			municipality: municipality
				? {
						_id: municipality._id,
						name: municipality.name,
						state: municipality.state,
					}
				: null,
		};
	},
});
// ═══════════════════════════════════════════════════════════════
// LIST BY USER - Get all alerts for a user
// ═══════════════════════════════════════════════════════════════
export const listByUser = defineRead({
	args: {
		limit: z.number().optional(),
		status: z
			.union([
				z.literal("pending"),
				z.literal("queued"),
				z.literal("sent"),
				z.literal("failed"),
				z.literal("skipped"),
			])
			.optional(),
	},
	handler: async (ctx, args) => {
		const user = await getCurrentUser(ctx);
		if (!user) return [];
		const limit = args.limit ?? 50;
		const alertsQuery = ctx.data
			.select("alerts")
			.orderBy(["userId", "_creationTime", "_id"])
			.where("userId", "=", user._id)
			.direction("desc");
		const alerts = await alertsQuery.limit(limit);
		// Filter by status if provided
		const filteredAlerts = args.status
			? alerts.filter((a) => a.status === args.status)
			: alerts;
		// Get related data for each alert
		const alertsWithDetails = await Promise.all(
			filteredAlerts.map(async (alert) => {
				const meeting = await ctx.data.find(alert.meetingId);
				let municipality = null;
				if (meeting) {
					municipality = await ctx.data.find(meeting.municipalityId);
				}
				return {
					...alert,
					meeting: meeting
						? {
								_id: meeting._id,
								title: meeting.title,
								meetingType: meeting.meetingType,
								meetingDate: meeting.meetingDate,
							}
						: null,
					municipality: municipality
						? {
								_id: municipality._id,
								name: municipality.name,
								state: municipality.state,
							}
						: null,
				};
			}),
		);
		return alertsWithDetails;
	},
});
// ═══════════════════════════════════════════════════════════════
// COUNT BY USER - Get alert counts for a user
// ═══════════════════════════════════════════════════════════════
export const countByUser = defineRead({
	args: {},
	handler: async (ctx) => {
		const user = await getCurrentUser(ctx);
		if (!user) {
			return {
				total: 0,
				pending: 0,
				sent: 0,
				failed: 0,
				unread: 0,
			};
		}
		const alerts = await ctx.data
			.select("alerts")
			.orderBy(["userId", "_creationTime", "_id"])
			.where("userId", "=", user._id)
			.all();
		return {
			total: alerts.length,
			pending: alerts.filter((a) => a.status === "pending").length,
			sent: alerts.filter((a) => a.status === "sent").length,
			failed: alerts.filter((a) => a.status === "failed").length,
			unread: alerts.filter((a) => a.status === "sent" && !a.readAt).length,
		};
	},
});
// ═══════════════════════════════════════════════════════════════
// GET UNREAD COUNT - Get count of unread sent alerts for header badge
// ═══════════════════════════════════════════════════════════════
export const getUnreadCount = defineRead({
	args: {},
	handler: async (ctx) => {
		const user = await getCurrentUser(ctx);
		if (!user) return 0;
		const alerts = await ctx.data
			.select("alerts")
			.orderBy(["userId", "_creationTime", "_id"])
			.where("userId", "=", user._id)
			.all();
		// Count sent alerts that haven't been read
		return alerts.filter((a) => a.status === "sent" && !a.readAt).length;
	},
});
// ═══════════════════════════════════════════════════════════════
// GET FEED - Get alerts for dashboard feed with full details
// ═══════════════════════════════════════════════════════════════
export const getFeed = defineRead({
	args: {
		limit: z.number().optional(),
	},
	handler: async (ctx, args) => {
		const user = await getCurrentUser(ctx);
		if (!user) return [];
		const limit = args.limit ?? 20;
		// Get sent alerts ordered by most recent
		const alerts = await ctx.data
			.select("alerts")
			.orderBy(["userId", "_creationTime", "_id"])
			.where("userId", "=", user._id)
			.direction("desc")
			.limit(limit * 2); // Take more to filter
		// Filter to sent alerts only
		const sentAlerts = alerts
			.filter((a) => a.status === "sent")
			.slice(0, limit);
		// Get related data for each alert
		const feedItems = await Promise.all(
			sentAlerts.map(async (alert) => {
				const [meeting, summary] = await Promise.all([
					ctx.data.find(alert.meetingId),
					ctx.data.find(alert.summaryId),
				]);
				let municipality = null;
				if (meeting) {
					municipality = await ctx.data.find(meeting.municipalityId);
				}
				return {
					_id: alert._id,
					kind: alert.kind ?? "summary",
					createdAt: alert.createdAt,
					sentAt: alert.sentAt,
					readAt: alert.readAt,
					matchedTopics: alert.matchedTopics,
					isNew: !alert.readAt,
					meeting: meeting
						? {
								_id: meeting._id,
								title: meeting.title,
								meetingType: meeting.meetingType,
								meetingDate: meeting.meetingDate,
							}
						: null,
					summary: summary
						? {
								_id: summary._id,
								executiveSummary: summary.executiveSummary,
								topics: summary.topics,
							}
						: null,
					municipality: municipality
						? {
								_id: municipality._id,
								name: municipality.name,
								state: municipality.state,
							}
						: null,
				};
			}),
		);
		return feedItems;
	},
});
// ═══════════════════════════════════════════════════════════════
// GET DELIVERY HEALTH - Admin-only alert delivery state overview
// ═══════════════════════════════════════════════════════════════
export const getDeliveryHealth = defineRead({
	args: {
		filter: z
			.union([
				z.literal("all"),
				z.literal("failed"),
				z.literal("retrying"),
				z.literal("stale_queued"),
				z.literal("queued"),
				z.literal("pending"),
			])
			.optional(),
		limit: z.number().optional(),
		scanLimit: z.number().optional(),
		outstandingScanLimit: z.number().optional(),
	},
	handler: async (ctx, args) => {
		const caller = await getCurrentUser(ctx);
		if (!caller?.isAdmin) {
			return null;
		}
		return await readDeliveryHealth(ctx, args);
	},
});
// ═══════════════════════════════════════════════════════════════
// GET PENDING BY FREQUENCY - Get pending alerts for a frequency (internal)
// Used by cron jobs to send digests
// ═══════════════════════════════════════════════════════════════
export const getPendingByFrequency = privateRead({
	args: {
		frequency: z.union([
			z.literal("immediate"),
			z.literal("daily"),
			z.literal("weekly"),
		]),
		alertId: entityId("alerts").optional(),
	},
	handler: async (ctx, args) => {
		const now = Date.now();
		const alerts = args.alertId
			? [await ctx.data.find(args.alertId)].filter(
					(alert): alert is Doc<"alerts"> => alert?.status === "pending",
				)
			: await ctx.data
					.select("alerts")
					.orderBy(["status", "scheduledFor", "_creationTime", "_id"])
					.where("status", "=", "pending")
					.all();
		// Filter by frequency and schedule time
		const readyAlerts = [];
		for (const alert of alerts) {
			// Skip if not scheduled yet or scheduled for the future
			if (alert.scheduledFor && alert.scheduledFor > now) {
				continue;
			}
			// Get the subscription to check frequency
			const subscription = await ctx.data.find(alert.subscriptionId);
			if (!subscription) continue;
			if (subscription.alertFrequency !== args.frequency) continue;
			if (!subscription.emailEnabled) continue;
			// Get user for email
			const user = await ctx.data.find(alert.userId);
			if (!user) continue;
			// Get meeting and municipality info
			const meeting = await ctx.data.find(alert.meetingId);
			if (!meeting) continue;
			const municipality = await ctx.data.find(meeting.municipalityId);
			if (!municipality || !isCoveragePublic(municipality)) continue;
			// Get summary
			const summary = await ctx.data.find(alert.summaryId);
			readyAlerts.push({
				alert,
				user: {
					_id: user._id,
					email: user.email,
					name: user.name,
				},
				meeting: {
					_id: meeting._id,
					slug: meeting.slug,
					title: meeting.title,
					meetingType: meeting.meetingType,
					meetingDate: meeting.meetingDate,
					sourceUrl: meeting.sourceUrl,
				},
				municipality: {
					_id: municipality._id,
					slug: municipality.slug,
					name: municipality.name,
					state: municipality.state,
				},
				summary: summary
					? {
							_id: summary._id,
							executiveSummary: summary.executiveSummary,
							topics: summary.topics,
							keyDecisions: summary.keyDecisions,
							sentiment: summary.sentiment,
							upcomingItems: summary.upcomingItems,
							sourceUrl: summary.sourceUrl,
						}
					: null,
			});
		}
		return readyAlerts;
	},
});
// ═══════════════════════════════════════════════════════════════
// GET PENDING FOR USER DIGEST - Group pending alerts by user for digest (internal)
// ═══════════════════════════════════════════════════════════════
export const getPendingForUserDigest = privateRead({
	args: {
		frequency: z.union([z.literal("daily"), z.literal("weekly")]),
		userId: entityId("users").optional(),
	},
	handler: async (ctx, args) => {
		const now = Date.now();
		// Get all pending alerts
		const query = ctx.data
			.select("alerts")
			.orderBy(["status", "_creationTime", "_id"])
			.where("status", "=", "pending");
		if (args.userId) query.where("userId", "=", args.userId);
		const alerts = await query.all();
		// Group by user, filtering by frequency
		const userAlerts = new Map<
			string,
			{
				user: {
					_id: string;
					email: string;
					name?: string;
				};
				alerts: Array<{
					alert: (typeof alerts)[0];
					meeting: {
						_id: string;
						slug?: string;
						title: string;
						meetingType: string;
						meetingDate: number;
						sourceUrl?: string;
					};
					municipality: {
						name: string;
						state: string;
						slug?: string;
					} | null;
					summary: {
						executiveSummary: string;
						topics: string[];
						keyDecisions: Doc<"summaries">["keyDecisions"];
						sentiment?: Doc<"summaries">["sentiment"];
						upcomingItems: Doc<"summaries">["upcomingItems"];
						sourceUrl?: string;
					} | null;
				}>;
			}
		>();
		for (const alert of alerts) {
			// Skip if scheduled for the future
			if (alert.scheduledFor && alert.scheduledFor > now) {
				continue;
			}
			const subscription = await ctx.data.find(alert.subscriptionId);
			if (!subscription) continue;
			if (subscription.alertFrequency !== args.frequency) continue;
			if (!subscription.emailEnabled) continue;
			const user = await ctx.data.find(alert.userId);
			if (!user) continue;
			const meeting = await ctx.data.find(alert.meetingId);
			if (!meeting) continue;
			const municipality = await ctx.data.find(meeting.municipalityId);
			if (!municipality || !isCoveragePublic(municipality)) continue;
			const summary = await ctx.data.find(alert.summaryId);
			const userId = user._id.toString();
			if (!userAlerts.has(userId)) {
				userAlerts.set(userId, {
					user: { _id: user._id, email: user.email, name: user.name },
					alerts: [],
				});
			}
			userAlerts.get(userId)?.alerts.push({
				alert,
				meeting: {
					_id: meeting._id,
					slug: meeting.slug,
					title: meeting.title,
					meetingType: meeting.meetingType,
					meetingDate: meeting.meetingDate,
					sourceUrl: meeting.sourceUrl,
				},
				municipality: {
					name: municipality.name,
					state: municipality.state,
					slug: municipality.slug,
				},
				summary: summary
					? {
							executiveSummary: summary.executiveSummary,
							topics: summary.topics,
							keyDecisions: summary.keyDecisions,
							sentiment: summary.sentiment,
							upcomingItems: summary.upcomingItems,
							sourceUrl: summary.sourceUrl,
						}
					: null,
			});
		}
		return Array.from(userAlerts.values());
	},
});
// ═══════════════════════════════════════════════════════════════
// CHECK DUPLICATE - Check if alert already exists for subscription/summary
// ═══════════════════════════════════════════════════════════════
export const checkDuplicate = privateRead({
	args: {
		subscriptionId: entityId("subscriptions"),
		summaryId: entityId("summaries"),
	},
	handler: async (ctx, args) => {
		const existing = await ctx.data
			.select("alerts")
			.orderBy(["userId", "_creationTime", "_id"])
			.where(
				sql.and(
					sql.eq(sql.column("subscriptionId"), args.subscriptionId),
					sql.eq(sql.column("summaryId"), args.summaryId),
				),
			)
			.one();
		return existing !== null;
	},
});
