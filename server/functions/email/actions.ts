import { z } from "zod";
import { internal } from "../../api";
import { env } from "../../env";
import { entityId } from "../../id";
import { privateTask } from "../../procedure";
import {
	dailyDigestConfig,
	deliverDigests,
	deliverImmediateAlert,
	weeklyDigestConfig,
} from "./alertDelivery";
import { sendViaCloudflare } from "./cloudflareEmail";
import { recoverStaleDeliveryReservations } from "./deliveryHelpers";
import type {
	DigestResults,
	PendingAlert,
	SendEmailResult,
	UserDigest,
} from "./deliveryTypes";

/** Minimal HTML→text fallback so transactional email has a text part
 * (improves deliverability; spam filters prefer both HTML and text). */
export function htmlToText(html: string): string {
	return html
		.replace(/<style[\s\S]*?<\/style>/gi, "")
		.replace(/<script[\s\S]*?<\/script>/gi, "")
		.replace(/<\/(p|div|tr|h[1-6]|li)>/gi, "\n")
		.replace(/<br\s*\/?>/gi, "\n")
		.replace(/<[^>]+>/g, "")
		.replace(/&nbsp;/g, " ")
		.replace(/&amp;/g, "&")
		.replace(/&lt;/g, "<")
		.replace(/&gt;/g, ">")
		.replace(/\n{3,}/g, "\n\n")
		.trim();
}
// ═══════════════════════════════════════════════════════════════
// SEND EMAIL - Core sending via Cloudflare Email Sending's REST API.
// ═══════════════════════════════════════════════════════════════
export const sendEmail = privateTask({
	args: {
		to: z.string(),
		subject: z.string(),
		html: z.string(),
		replyTo: z.string().optional(),
		deliveryKey: z.string().optional(),
	},
	handler: async (_ctx, args): Promise<SendEmailResult> => {
		if (env.OUTBOUND_ENABLED !== "true")
			return {
				success: false,
				error: "Outbound delivery is disabled",
				retryable: true,
			};
		if (
			env.DEPLOYMENT_STAGE === "staging" &&
			(!env.STAGING_MAIL_TO ||
				args.to.trim().toLowerCase() !== env.STAGING_MAIL_TO.toLowerCase() ||
				!env.EMAIL_FROM_ADDRESS)
		)
			return {
				success: false,
				error:
					"Staging mail is restricted to its configured test recipient and verified sender",
			};
		const apiToken = env.EMAIL_API_TOKEN;
		const accountId = env.EMAIL_ACCOUNT_ID;
		if (!apiToken || !accountId) {
			console.error("EMAIL_API_TOKEN / EMAIL_ACCOUNT_ID not configured");
			return {
				success: false,
				error: "Cloudflare email service not configured",
				retryable: true,
			};
		}
		return await sendViaCloudflare({
			apiToken,
			accountId,
			to: args.to,
			subject: args.subject,
			html: args.html,
			text: htmlToText(args.html),
			replyTo: args.replyTo,
			deliveryKey: args.deliveryKey,
		});
	},
});
// ═══════════════════════════════════════════════════════════════
// SEND IMMEDIATE ALERT - Send single meeting notification
// ═══════════════════════════════════════════════════════════════
export const sendImmediateAlert = privateTask({
	args: {
		alertId: entityId("alerts"),
		recoverStaleQueued: z.boolean().optional(),
	},
	handler: async (ctx, args): Promise<SendEmailResult> => {
		if (args.recoverStaleQueued !== false) {
			await recoverStaleDeliveryReservations(ctx);
		}
		// Get alert with all related data
		const alertData = (await ctx.call(
			internal.functions.alerts.queries.getPendingByFrequency,
			{ frequency: "immediate", alertId: args.alertId },
		)) as PendingAlert[];
		// Find our specific alert
		const alertInfo = alertData.find((a) => a.alert._id === args.alertId);
		if (!alertInfo) {
			return { success: false, error: "Alert not found or not ready" };
		}
		return await deliverImmediateAlert(ctx, args.alertId, alertInfo);
	},
});
// ═══════════════════════════════════════════════════════════════
// SEND DAILY DIGEST
// ═══════════════════════════════════════════════════════════════
export const sendDailyDigest = privateTask({
	args: { userId: entityId("users").optional() },
	handler: async (ctx, args): Promise<DigestResults> => {
		await recoverStaleDeliveryReservations(ctx);
		const results: DigestResults = {
			sent: 0,
			failed: 0,
			retrying: 0,
			errors: [],
		};
		// Get all pending alerts grouped by user
		const userDigests = (await ctx.call(
			internal.functions.alerts.queries.getPendingForUserDigest,
			{ frequency: "daily", userId: args.userId },
		)) as UserDigest[];
		if (!args.userId) {
			for (const digest of userDigests)
				await ctx.jobs.enqueue(
					0,
					internal.functions.email.actions.sendDailyDigest,
					{ userId: digest.user._id },
				);
			return { ...results, scheduled: userDigests.length };
		}
		return await deliverDigests(
			ctx,
			userDigests,
			args.userId,
			dailyDigestConfig,
			results,
		);
	},
});
// ═══════════════════════════════════════════════════════════════
// SEND WEEKLY DIGEST
// ═══════════════════════════════════════════════════════════════
export const sendWeeklyDigest = privateTask({
	args: { userId: entityId("users").optional() },
	handler: async (ctx, args): Promise<DigestResults> => {
		await recoverStaleDeliveryReservations(ctx);
		const results: DigestResults = {
			sent: 0,
			failed: 0,
			retrying: 0,
			errors: [],
		};
		// Get all pending alerts grouped by user
		const userDigests = (await ctx.call(
			internal.functions.alerts.queries.getPendingForUserDigest,
			{ frequency: "weekly", userId: args.userId },
		)) as UserDigest[];
		if (!args.userId) {
			for (const digest of userDigests)
				await ctx.jobs.enqueue(
					0,
					internal.functions.email.actions.sendWeeklyDigest,
					{ userId: digest.user._id },
				);
			return { ...results, scheduled: userDigests.length };
		}
		return await deliverDigests(
			ctx,
			userDigests,
			args.userId,
			weeklyDigestConfig,
			results,
		);
	},
});
// ═══════════════════════════════════════════════════════════════
// PROCESS IMMEDIATE ALERTS - Process all pending immediate alerts
// Called by cron job every 5 minutes
// ═══════════════════════════════════════════════════════════════
export const processImmediateAlerts = privateTask({
	args: {},
	handler: async (ctx): Promise<{ scheduled: number }> => {
		await recoverStaleDeliveryReservations(ctx);
		const pendingAlerts = await ctx.call(
			internal.functions.alerts.queries.getPendingByFrequency,
			{ frequency: "immediate" },
		);
		for (const alertInfo of pendingAlerts) {
			await ctx.jobs.enqueue(
				0,
				internal.functions.email.actions.sendImmediateAlert,
				{ alertId: alertInfo.alert._id, recoverStaleQueued: false },
			);
		}
		return { scheduled: pendingAlerts.length };
	},
});
