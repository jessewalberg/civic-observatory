import type { MeetingData } from "./templateTypes";

// ═══════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════
export function formatDate(timestamp: number): string {
	return new Date(timestamp).toLocaleDateString("en-US", {
		weekday: "long",
		year: "numeric",
		month: "long",
		day: "numeric",
	});
}
export function formatMeetingType(type: string): string {
	const labels: Record<string, string> = {
		city_council: "City Council",
		school_board: "School Board",
		planning_commission: "Planning Commission",
		zoning_board: "Zoning Board",
		budget_committee: "Budget Committee",
		other: "Meeting",
	};
	return labels[type] ?? type;
}
export function escapeHtml(value: string): string {
	return value
		.replace(/&/g, "&amp;")
		.replace(/"/g, "&quot;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/'/g, "&#39;");
}
export function uniqueLabels(values: string[]): string[] {
	const labels: string[] = [];
	const seen = new Set<string>();
	for (const value of values) {
		const label = value.trim();
		if (!label) continue;
		const key = label.toLowerCase();
		if (seen.has(key)) continue;
		seen.add(key);
		labels.push(label);
	}
	return labels;
}
export function topicsForMeeting(meeting: MeetingData): string[] {
	const matchedTopics = uniqueLabels(meeting.matchedTopics);
	if (matchedTopics.length > 0) return matchedTopics;
	const topics = uniqueLabels(meeting.topics);
	return topics.length > 0 ? topics : ["Other Updates"];
}
export function primaryTopicForMeeting(meeting: MeetingData): string {
	return topicsForMeeting(meeting)[0] ?? "Other Updates";
}
export function renderTopics(
	topics: string[],
	matchedTopics: string[],
): string {
	return topics
		.slice(0, 5)
		.map((topic) => {
			const isMatched = matchedTopics.some((mt) =>
				topic.toLowerCase().includes(mt.toLowerCase()),
			);
			return `<span class="topic-tag ${isMatched ? "matched-tag" : ""}">${escapeHtml(topic)}</span>`;
		})
		.join("");
}
export function renderKeyDecisions(
	decisions: MeetingData["keyDecisions"],
): string {
	if (!decisions || decisions.length === 0) return "";
	const decisionsHtml = decisions
		.slice(0, 3)
		.map((d) => {
			let voteHtml = "";
			if (d.voteResult) {
				const voteClass = d.voteResult.passed ? "" : "failed";
				const voteText = d.voteResult.passed ? "Passed" : "Failed";
				voteHtml = `<div class="vote-result ${voteClass}">${voteText} (${d.voteResult.yes}-${d.voteResult.no})</div>`;
			}
			return `
        <div class="decision">
          <div class="decision-title">${escapeHtml(d.title)}</div>
          <div class="decision-desc">${escapeHtml(d.description)}</div>
          ${voteHtml}
        </div>
      `;
		})
		.join("");
	return `
    <div class="section-title">Key Decisions</div>
    ${decisionsHtml}
  `;
}
export function countAgendaPreviews(meetings: MeetingData[]): number {
	return meetings.filter((meeting) => meeting.alertKind === "agenda_preview")
		.length;
}
export function describeDigestItems(meetings: MeetingData[]): {
	subjectLabel: string;
	introLabel: string;
} {
	const agendaPreviewCount = countAgendaPreviews(meetings);
	const hasOnlyAgendaPreviews =
		meetings.length > 0 && agendaPreviewCount === meetings.length;
	const hasMixedAlertKinds =
		agendaPreviewCount > 0 && agendaPreviewCount < meetings.length;
	if (hasOnlyAgendaPreviews) {
		const agendaPreviewNoun =
			meetings.length === 1 ? "agenda preview" : "agenda previews";
		return {
			subjectLabel: `${meetings.length} ${agendaPreviewNoun}`,
			introLabel: `upcoming ${agendaPreviewNoun}`,
		};
	}
	if (hasMixedAlertKinds) {
		return {
			subjectLabel: `${meetings.length} meeting updates`,
			introLabel: "meeting updates, including summaries and agenda previews,",
		};
	}
	return {
		subjectLabel: `${meetings.length} new ${meetings.length === 1 ? "summary" : "summaries"}`,
		introLabel: `new meeting ${meetings.length === 1 ? "summary" : "summaries"}`,
	};
}
export function safeSourceHref(
	sourceUrl: string | undefined,
): string | undefined {
	const trimmed = sourceUrl?.trim();
	if (!trimmed) return undefined;
	try {
		const url = new URL(trimmed);
		return url.protocol === "http:" || url.protocol === "https:"
			? url.href
			: undefined;
	} catch {
		return undefined;
	}
}
export function escapeHtmlAttribute(value: string): string {
	return escapeHtml(value);
}
