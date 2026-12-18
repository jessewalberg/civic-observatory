import { z } from "zod";
import { internal } from "../../api";
import { env } from "../../env";
import { entityId } from "../../id";
import { readModelContent } from "../../modelResponse";
import { privateTask } from "../../procedure";
import { MAX_CONTENT_LENGTH } from "./contentHydration";
import type { SummaryKind } from "./summarizeSteps";
import {
	loadMeetingForSummary,
	recordSummaryFailure,
	saveSummaryAndTriggerAlerts,
} from "./summarizeSteps";
import { parseAndValidateSummary } from "./summaryParsing";

// Id type used in inline type annotations
const summaryKindValidator = z.union([
	z.literal("summary"),
	z.literal("agenda_preview"),
]);
// ═══════════════════════════════════════════════════════════════
// SUMMARIZE MEETING - Main action to process a meeting
// ═══════════════════════════════════════════════════════════════
export const summarizeMeeting = privateTask({
	args: {
		meetingId: entityId("meetings"),
		kind: summaryKindValidator.optional(),
	},
	handler: async (
		ctx,
		args,
	): Promise<{
		success: boolean;
		error?: string;
	}> => {
		const startTime = Date.now();
		const summaryKind: SummaryKind = args.kind ?? "summary";
		try {
			// 1. Update status to processing
			await ctx.call(internal.functions.ai.mutations.updateMeetingStatus, {
				meetingId: args.meetingId,
				status: "processing",
			});
			// 2. Get meeting with municipality (extract / hydrate content when missing)
			const { meeting, rawContent } = await loadMeetingForSummary(
				ctx,
				args.meetingId,
			);
			// 3. Build the prompt
			const prompt = buildPrompt({
				title: meeting.title,
				municipalityName: meeting.municipality?.name ?? "Unknown Municipality",
				state: meeting.municipality?.state ?? "Unknown State",
				meetingType: meeting.meetingType,
				date: new Date(meeting.meetingDate).toLocaleDateString("en-US", {
					weekday: "long",
					year: "numeric",
					month: "long",
					day: "numeric",
				}),
				meetingDateMs: meeting.meetingDate,
				content: rawContent,
			});
			// 4. Call OpenRouter API
			const apiKey = env.OPENROUTER_API_KEY;
			if (!apiKey) {
				throw new Error("OPENROUTER_API_KEY is not configured");
			}
			const response = await callOpenRouterAPI(apiKey, prompt);
			// 5. Parse and validate the response
			const summary = parseAndValidateSummary(response);
			// 6-8. Persist the summary, update meeting status and trigger alerts
			await saveSummaryAndTriggerAlerts(ctx, {
				meetingId: args.meetingId,
				summaryKind,
				summary,
				startTime,
			});
			return { success: true };
		} catch (error) {
			const errorMessage =
				error instanceof Error ? error.message : "Unknown error";
			await recordSummaryFailure(ctx, {
				meetingId: args.meetingId,
				summaryKind,
				errorMessage,
			});
			return { success: false, error: errorMessage };
		}
	},
});
// ═══════════════════════════════════════════════════════════════
// PROCESS PENDING MEETINGS - Batch process pending meetings
// ═══════════════════════════════════════════════════════════════
export const processPendingMeetings = privateTask({
	args: {
		limit: z.number().optional(),
	},
	handler: async (ctx, args): Promise<{ scheduled: number }> => {
		const limit = args.limit ?? 10;
		// Get pending meetings
		const pendingMeetings = await ctx.call(
			internal.functions.ai.queries.getPendingMeetings,
			{ limit },
		);
		for (const meeting of pendingMeetings) {
			await ctx.jobs.enqueue(
				0,
				internal.functions.ai.summarize.summarizeMeeting,
				{ meetingId: meeting._id },
			);
		}
		return { scheduled: pendingMeetings.length };
	},
});
// ═══════════════════════════════════════════════════════════════
// RETRY FAILED MEETING - Retry a specific failed meeting
// ═══════════════════════════════════════════════════════════════
export const retryFailedMeeting = privateTask({
	args: {
		meetingId: entityId("meetings"),
	},
	handler: async (
		ctx,
		args,
	): Promise<{
		success: boolean;
		error?: string;
	}> => {
		// Reset meeting to pending first
		await ctx.call(internal.functions.ai.mutations.updateMeetingStatus, {
			meetingId: args.meetingId,
			status: "pending",
		});
		// Then process it
		const result = await ctx.call(
			internal.functions.ai.summarize.summarizeMeeting,
			{
				meetingId: args.meetingId,
			},
		);
		return result;
	},
});
// ═══════════════════════════════════════════════════════════════
// PROCESS NEWLY-PAST MEETINGS - Summarize meetings whose date has now passed
// ═══════════════════════════════════════════════════════════════
export const processNewlyPastMeetings = privateTask({
	args: {
		limit: z.number().optional(),
	},
	handler: async (
		ctx,
		args,
	): Promise<{
		found: number;
		scheduled: number;
	}> => {
		const limit = args.limit ?? 20;
		const now = Date.now();
		// Get pending meetings whose date has passed
		const pendingMeetings = await ctx.call(
			internal.functions.ai.queries.getPendingMeetings,
			{ limit: limit * 2 },
		);
		// Filter to only past meetings
		const pastPending = pendingMeetings.filter(
			(m: { meetingDate: number }) => m.meetingDate <= now,
		);
		const toProcess = pastPending.slice(0, limit);
		for (const meeting of toProcess) {
			await ctx.jobs.enqueue(
				0,
				internal.functions.ai.summarize.summarizeMeeting,
				{ meetingId: meeting._id },
			);
		}
		return { found: pastPending.length, scheduled: toProcess.length };
	},
});
// ═══════════════════════════════════════════════════════════════
// Helper: Build the prompt
// ═══════════════════════════════════════════════════════════════
interface PromptParams {
	title: string;
	municipalityName: string;
	state: string;
	meetingType: string;
	date: string;
	meetingDateMs: number;
	content: string;
}
function buildPrompt(params: PromptParams): {
	system: string;
	user: string;
} {
	const meetingTypeLabels: Record<string, string> = {
		city_council: "City Council",
		school_board: "School Board",
		planning_commission: "Planning Commission",
		zoning_board: "Zoning Board",
		budget_committee: "Budget Committee",
		other: "Other",
	};
	const isFutureMeeting = params.meetingDateMs > Date.now();
	const docType = isFutureMeeting
		? "AGENDA (meeting has not yet occurred)"
		: "MINUTES/POST-MEETING DOCUMENT";
	const system = `You are an expert analyst of local government proceedings. Analyze meeting documents and produce structured JSON summaries that help citizens understand what happened.

Be: Accurate, neutral, accessible, actionable.
Output: Valid JSON only.`;
	const user = `Analyze this municipal meeting ${isFutureMeeting ? "agenda" : "document"} and return a JSON summary.

MEETING: ${params.title}
MUNICIPALITY: ${params.municipalityName}, ${params.state}
TYPE: ${meetingTypeLabels[params.meetingType] ?? params.meetingType}
DATE: ${params.date}
DOCUMENT TYPE: ${docType}

DOCUMENT:
${params.content.slice(0, MAX_CONTENT_LENGTH)}

---

Return ONLY valid JSON:

{
  "executiveSummary": "2-3 sentences of key outcomes",
  "keyDecisions": [
    {
      "title": "Decision title",
      "description": "What was decided",
      "voteResult": {"yes": 5, "no": 2, "abstain": 0, "passed": true},
      "topics": ["budget", "housing"],
      "importance": "high|medium|low"
    }
  ],
  "discussionTopics": [
    {
      "topic": "Topic name",
      "summary": "What was discussed",
      "category": "budget|zoning|infrastructure|safety|education|environment|housing|transportation|other"
    }
  ],
  "publicComments": {
    "count": 5,
    "summary": "What residents said",
    "themes": ["theme1", "theme2"],
    "sentiment": "positive|negative|mixed|neutral"
  },
  "upcomingItems": [
    {"title": "Future item", "expectedDate": "date if known"}
  ],
  "topics": ["budget", "safety"],
  "sentiment": "routine|contentious|celebratory|urgent"
}

RULES:
- Only include voteResult if explicit counts mentioned
- publicComments can be null if none
- Be concise but informative
- "topics" and "category" MUST only use these values: budget, zoning, infrastructure, safety, education, environment, housing, transportation, other`;
	return { system, user };
}
// ═══════════════════════════════════════════════════════════════
// Helper: Call OpenRouter API
// ═══════════════════════════════════════════════════════════════
async function callOpenRouterAPI(
	apiKey: string,
	prompt: {
		system: string;
		user: string;
	},
): Promise<string> {
	if (env.OUTBOUND_ENABLED !== "true")
		throw new Error("AI processing is disabled");
	const response = await fetch(
		"https://openrouter.ai/api/v1/chat/completions",
		{
			method: "POST",
			signal: AbortSignal.timeout(90_000),
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${apiKey}`,
				"HTTP-Referer": "https://civicobservatory.com",
				"X-Title": "Civic Observatory",
			},
			body: JSON.stringify({
				model: "anthropic/claude-sonnet-4",
				max_tokens: 4096,
				messages: [
					{
						role: "system",
						content: prompt.system,
					},
					{
						role: "user",
						content: prompt.user,
					},
				],
			}),
		},
	);
	if (!response.ok) {
		throw new Error(`OpenRouter API returned ${response.status}`);
	}
	return readModelContent(response);
}
