// ═══════════════════════════════════════════════════════════════
// EMAIL TEMPLATES - HTML templates for alert emails
// ═══════════════════════════════════════════════════════════════
import { renderMeetingCard } from "./templateCard";
import {
	describeDigestItems,
	escapeHtml,
	escapeHtmlAttribute,
} from "./templateHelpers";
import { baseStyles } from "./templateStyles";
import type { EmailParams, MeetingData } from "./templateTypes";
import {
	renderWeeklyEditorialHighlights,
	renderWeeklyMunicipalitySections,
} from "./templateWeekly";

// ═══════════════════════════════════════════════════════════════
// IMMEDIATE ALERT TEMPLATE - Single meeting notification
// ═══════════════════════════════════════════════════════════════
export function immediateAlertTemplate(
	meeting: MeetingData,
	params: EmailParams,
): {
	subject: string;
	html: string;
} {
	const isAgendaPreview = meeting.alertKind === "agenda_preview";
	const subject = isAgendaPreview
		? `Agenda Preview: ${meeting.title} - ${meeting.municipalityName}`
		: `New Summary: ${meeting.title} - ${meeting.municipalityName}`;
	const intro = isAgendaPreview
		? "An upcoming agenda preview is available that matches your subscription:"
		: "A new meeting summary is available that matches your subscription:";
	const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(subject)}</title>
  <style>${baseStyles}</style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Civic<span class="accent">Pulse</span></h1>
    </div>
    <div class="content">
      <p style="font-size: 16px; margin-bottom: 24px;">
        ${params.userName ? `Hi ${escapeHtml(params.userName)},` : "Hi there,"}<br><br>
        ${intro}
      </p>

      ${renderMeetingCard(meeting)}

      <div class="divider"></div>

      <p style="font-size: 14px; color: #666; text-align: center;">
        You're receiving this because you subscribed to alerts for ${escapeHtml(meeting.municipalityName)}.
      </p>
    </div>
    <div class="footer">
      <p>
        <a href="${escapeHtmlAttribute(params.manageSubscriptionsUrl)}">Manage Subscriptions</a> |
        <a href="${escapeHtmlAttribute(params.unsubscribeUrl)}">Unsubscribe</a>
      </p>
      <p style="margin-top: 16px;">
        Civic Observatory - Stay informed about your local government
      </p>
    </div>
  </div>
</body>
</html>
  `;
	return { subject, html };
}
// ═══════════════════════════════════════════════════════════════
// DAILY DIGEST TEMPLATE - Multiple meetings from the day
// ═══════════════════════════════════════════════════════════════
export function dailyDigestTemplate(
	meetings: MeetingData[],
	params: EmailParams,
): {
	subject: string;
	html: string;
} {
	const date = new Date().toLocaleDateString("en-US", {
		weekday: "long",
		month: "long",
		day: "numeric",
	});
	const digestItems = describeDigestItems(meetings);
	const subject = `Daily Digest: ${digestItems.subjectLabel} - ${date}`;
	const meetingsHtml = meetings.map(renderMeetingCard).join("");
	const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(subject)}</title>
  <style>${baseStyles}</style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Civic<span class="accent">Pulse</span></h1>
    </div>
    <div class="content">
      <p style="font-size: 16px; margin-bottom: 8px;">
        ${params.userName ? `Hi ${escapeHtml(params.userName)},` : "Hi there,"}
      </p>
      <p style="font-size: 16px; margin-bottom: 24px;">
        Here's your daily digest with <strong>${meetings.length}</strong> ${digestItems.introLabel} matching your subscriptions:
      </p>

      ${meetingsHtml}

      <div class="divider"></div>

      <div style="text-align: center;">
        <a href="${escapeHtmlAttribute(`${params.baseUrl}/explore`)}" class="btn btn-outline" style="margin-right: 8px;">
          Explore More
        </a>
        <a href="${escapeHtmlAttribute(params.manageSubscriptionsUrl)}" class="btn btn-outline">
          Manage Subscriptions
        </a>
      </div>
    </div>
    <div class="footer">
      <p>
        You're receiving this daily digest based on your subscription preferences.
      </p>
      <p>
        <a href="${escapeHtmlAttribute(params.manageSubscriptionsUrl)}">Manage Subscriptions</a> |
        <a href="${escapeHtmlAttribute(params.unsubscribeUrl)}">Unsubscribe from digests</a>
      </p>
      <p style="margin-top: 16px;">
        Civic Observatory - Stay informed about your local government
      </p>
    </div>
  </div>
</body>
</html>
  `;
	return { subject, html };
}
// ═══════════════════════════════════════════════════════════════
// WEEKLY DIGEST TEMPLATE - Weekly summary with stats
// ═══════════════════════════════════════════════════════════════
export function weeklyDigestTemplate(
	meetings: MeetingData[],
	params: EmailParams & {
		weekStats?: {
			totalMeetings: number;
			municipalities: number;
		};
	},
): {
	subject: string;
	html: string;
} {
	const weekStart = new Date();
	weekStart.setDate(weekStart.getDate() - 7);
	const weekEnd = new Date();
	const dateRange = `${weekStart.toLocaleDateString("en-US", { month: "short", day: "numeric" })} - ${weekEnd.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
	const digestItems = describeDigestItems(meetings);
	const subject = `Weekly Digest: ${digestItems.subjectLabel} - ${dateRange}`;
	const statsHtml = params.weekStats
		? `
      <div style="background-color: #f8f9fa; border-radius: 8px; padding: 20px; margin-bottom: 24px; text-align: center;">
        <div style="display: inline-block; margin: 0 20px;">
          <div style="font-size: 32px; font-weight: 700; color: #FF6B4A;">${params.weekStats.totalMeetings}</div>
          <div style="font-size: 14px; color: #666;">Meetings This Week</div>
        </div>
        <div style="display: inline-block; margin: 0 20px;">
          <div style="font-size: 32px; font-weight: 700; color: #FF6B4A;">${params.weekStats.municipalities}</div>
          <div style="font-size: 14px; color: #666;">Municipalities</div>
        </div>
        <div style="display: inline-block; margin: 0 20px;">
          <div style="font-size: 32px; font-weight: 700; color: #FF6B4A;">${meetings.length}</div>
          <div style="font-size: 14px; color: #666;">Matching Your Interests</div>
        </div>
      </div>
    `
		: "";
	const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(subject)}</title>
  <style>${baseStyles}</style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Civic<span class="accent">Pulse</span></h1>
      <p style="color: #a0a0a5; margin: 8px 0 0 0; font-size: 14px;">
        Weekly Digest | ${dateRange}
      </p>
    </div>
    <div class="content">
      <p style="font-size: 16px; margin-bottom: 24px;">
        ${params.userName ? `Hi ${escapeHtml(params.userName)},` : "Hi there,"}<br><br>
        Here's your weekly digest of ${digestItems.introLabel} matching your interests:
      </p>

      ${statsHtml}

      ${renderWeeklyEditorialHighlights(meetings)}

      ${renderWeeklyMunicipalitySections(meetings)}

      <div class="divider"></div>

      <div style="text-align: center;">
        <a href="${escapeHtmlAttribute(`${params.baseUrl}/explore`)}" class="btn">
          Explore All Meetings
        </a>
      </div>
    </div>
    <div class="footer">
      <p>
        You're receiving this weekly digest based on your subscription preferences.
      </p>
      <p>
        <a href="${escapeHtmlAttribute(params.manageSubscriptionsUrl)}">Manage Subscriptions</a> |
        <a href="${escapeHtmlAttribute(params.unsubscribeUrl)}">Unsubscribe from digests</a>
      </p>
      <p style="margin-top: 16px;">
        Civic Observatory - Stay informed about your local government
      </p>
    </div>
  </div>
</body>
</html>
  `;
	return { subject, html };
}
// ═══════════════════════════════════════════════════════════════
// EXPORT TYPES for use in actions
// ═══════════════════════════════════════════════════════════════
export type { MeetingData, EmailParams };
