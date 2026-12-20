export interface ParsedSummary {
	executiveSummary: string;
	keyDecisions: Array<{
		title: string;
		description: string;
		voteResult?: {
			yes: number;
			no: number;
			abstain: number;
			passed: boolean;
		};
		topics: string[];
		importance?: "high" | "medium" | "low";
	}>;
	discussionTopics: Array<{
		topic: string;
		summary: string;
		category: string;
	}>;
	publicComments?: {
		count: number;
		summary: string;
		themes: string[];
		sentiment?: "positive" | "negative" | "mixed" | "neutral";
	};
	upcomingItems: Array<{
		title: string;
		expectedDate?: string;
	}>;
	topics: string[];
	sentiment?: "routine" | "contentious" | "celebratory" | "urgent";
}
const VALID_TOPICS = new Set([
	"budget",
	"zoning",
	"infrastructure",
	"safety",
	"education",
	"environment",
	"housing",
	"transportation",
	"other",
]);
// Map common AI-generated category names to our valid topics
const TOPIC_ALIASES: Record<string, string> = {
	public_safety: "safety",
	utilities: "infrastructure",
	parks: "environment",
	economic_dev: "budget",
	healthcare: "safety",
	elections: "other",
	finance: "budget",
	planning: "zoning",
	development: "zoning",
	transit: "transportation",
	traffic: "transportation",
	water: "infrastructure",
	sewer: "infrastructure",
	police: "safety",
	fire: "safety",
	schools: "education",
	recreation: "environment",
};
function normalizeTopic(topic: string): string {
	const lower = topic.toLowerCase().trim();
	if (VALID_TOPICS.has(lower)) return lower;
	if (TOPIC_ALIASES[lower]) return TOPIC_ALIASES[lower];
	return "other";
}

type JsonObject = Record<string, unknown>;
function extractJsonObject(response: string): JsonObject {
	// Extract JSON from response (handle markdown code blocks)
	let jsonStr = response.trim();
	// Remove markdown code blocks if present
	if (jsonStr.startsWith("```json")) {
		jsonStr = jsonStr.slice(7);
	} else if (jsonStr.startsWith("```")) {
		jsonStr = jsonStr.slice(3);
	}
	if (jsonStr.endsWith("```")) {
		jsonStr = jsonStr.slice(0, -3);
	}
	jsonStr = jsonStr.trim();
	// Parse JSON
	let parsed: unknown;
	try {
		parsed = JSON.parse(jsonStr);
	} catch (e) {
		throw new Error(`Failed to parse JSON response: ${e}`);
	}
	// Type guard and validation
	if (typeof parsed !== "object" || parsed === null) {
		throw new Error("Response is not an object");
	}
	return parsed as JsonObject;
}
function assertRequiredFields(obj: JsonObject): void {
	// Validate required fields
	if (typeof obj.executiveSummary !== "string" || !obj.executiveSummary) {
		throw new Error("Missing or invalid executiveSummary");
	}
	if (!Array.isArray(obj.keyDecisions)) {
		throw new Error("Missing or invalid keyDecisions");
	}
	if (!Array.isArray(obj.discussionTopics)) {
		throw new Error("Missing or invalid discussionTopics");
	}
	if (!Array.isArray(obj.upcomingItems)) {
		throw new Error("Missing or invalid upcomingItems");
	}
	if (!Array.isArray(obj.topics)) {
		throw new Error("Missing or invalid topics");
	}
}
function parseKeyDecision(decision: unknown): ParsedSummary["keyDecisions"][0] {
	if (typeof decision !== "object" || decision === null) {
		throw new Error("Invalid key decision");
	}
	const d = decision as JsonObject;
	const result: ParsedSummary["keyDecisions"][0] = {
		title: String(d.title ?? "Untitled Decision"),
		description: String(d.description ?? ""),
		topics: Array.isArray(d.topics)
			? d.topics.map((t: unknown) => normalizeTopic(String(t)))
			: [],
	};
	if (d.voteResult && typeof d.voteResult === "object") {
		const vr = d.voteResult as JsonObject;
		result.voteResult = {
			yes: Number(vr.yes ?? 0),
			no: Number(vr.no ?? 0),
			abstain: Number(vr.abstain ?? 0),
			passed: Boolean(vr.passed),
		};
	}
	if (
		d.importance &&
		["high", "medium", "low"].includes(String(d.importance))
	) {
		result.importance = String(d.importance) as "high" | "medium" | "low";
	}
	return result;
}
function parseDiscussionTopic(
	topic: unknown,
): ParsedSummary["discussionTopics"][0] {
	if (typeof topic !== "object" || topic === null) {
		throw new Error("Invalid discussion topic");
	}
	const t = topic as JsonObject;
	return {
		topic: String(t.topic ?? "Untitled Topic"),
		summary: String(t.summary ?? ""),
		category: normalizeTopic(String(t.category ?? "other")),
	};
}
function parsePublicComments(obj: JsonObject): ParsedSummary["publicComments"] {
	if (!obj.publicComments || typeof obj.publicComments !== "object") {
		return undefined;
	}
	const pc = obj.publicComments as JsonObject;
	const publicCommentsResult: NonNullable<ParsedSummary["publicComments"]> = {
		count: Number(pc.count ?? 0),
		summary: String(pc.summary ?? ""),
		themes: Array.isArray(pc.themes) ? pc.themes.map(String) : [],
	};
	if (
		pc.sentiment &&
		["positive", "negative", "mixed", "neutral"].includes(String(pc.sentiment))
	) {
		publicCommentsResult.sentiment = String(pc.sentiment) as
			| "positive"
			| "negative"
			| "mixed"
			| "neutral";
	}
	return publicCommentsResult;
}
function parseUpcomingItem(item: unknown): ParsedSummary["upcomingItems"][0] {
	if (typeof item !== "object" || item === null) {
		throw new Error("Invalid upcoming item");
	}
	const i = item as JsonObject;
	const result: ParsedSummary["upcomingItems"][0] = {
		title: String(i.title ?? "Untitled Item"),
	};
	if (i.expectedDate) {
		result.expectedDate = String(i.expectedDate);
	}
	return result;
}
function parseSentiment(obj: JsonObject): ParsedSummary["sentiment"] {
	if (
		obj.sentiment &&
		["routine", "contentious", "celebratory", "urgent"].includes(
			String(obj.sentiment),
		)
	) {
		return String(obj.sentiment) as ParsedSummary["sentiment"];
	}
	return undefined;
}
export function parseAndValidateSummary(response: string): ParsedSummary {
	const obj = extractJsonObject(response);
	assertRequiredFields(obj);
	const keyDecisions = (obj.keyDecisions as unknown[]).map(parseKeyDecision);
	const discussionTopics = (obj.discussionTopics as unknown[]).map(
		parseDiscussionTopic,
	);
	const publicComments = parsePublicComments(obj);
	const upcomingItems = (obj.upcomingItems as unknown[]).map(parseUpcomingItem);
	const sentiment = parseSentiment(obj);
	return {
		executiveSummary: obj.executiveSummary as string,
		keyDecisions,
		discussionTopics,
		publicComments,
		upcomingItems,
		topics: [
			...new Set(
				(obj.topics as unknown[]).map((t) => normalizeTopic(String(t))),
			),
		],
		sentiment,
	};
}
