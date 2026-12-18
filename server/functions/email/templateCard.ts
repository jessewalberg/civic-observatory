import {
	escapeHtml,
	escapeHtmlAttribute,
	formatDate,
	formatMeetingType,
	renderKeyDecisions,
	renderTopics,
	safeSourceHref,
} from "./templateHelpers";
import type { MeetingData } from "./templateTypes";

export function renderMeetingCard(meeting: MeetingData): string {
	const isAgendaPreview = meeting.alertKind === "agenda_preview";
	const sourceHref = safeSourceHref(meeting.sourceUrl);
	const sourceLink = sourceHref
		? `<a href="${escapeHtmlAttribute(sourceHref)}" class="btn btn-outline" style="margin-left: 8px;">View Source</a>`
		: "";
	const actionLabel = isAgendaPreview
		? "View Meeting Agenda"
		: "View Full Summary";
	const previewNotice = isAgendaPreview
		? `<p style="font-size: 13px; color: #2563eb; font-weight: 600; margin: 0 0 12px 0;">Upcoming agenda preview based on published agenda content.</p>`
		: "";
	return `
    <div class="meeting-card">
      <h3 class="meeting-title">${escapeHtml(meeting.title)}</h3>
      <div class="meeting-meta">
        ${escapeHtml(formatMeetingType(meeting.meetingType))} | ${escapeHtml(meeting.municipalityName)}, ${escapeHtml(meeting.municipalityState)}<br>
        ${formatDate(meeting.meetingDate)}
      </div>
      ${previewNotice}
      <div class="meeting-summary">${escapeHtml(meeting.executiveSummary)}</div>
      <div class="topics">
        ${renderTopics(meeting.topics, meeting.matchedTopics)}
      </div>
      ${renderKeyDecisions(meeting.keyDecisions)}
      <a href="${escapeHtmlAttribute(meeting.meetingUrl)}" class="btn">${actionLabel}</a>
      ${sourceLink}
    </div>
  `;
}
