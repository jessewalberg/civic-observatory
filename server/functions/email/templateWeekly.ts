import { renderMeetingCard } from "./templateCard";
import { escapeHtml, primaryTopicForMeeting } from "./templateHelpers";
import type { MeetingData } from "./templateTypes";

export function renderWeeklyEditorialHighlights(
	meetings: MeetingData[],
): string {
	const notableSentiments = meetings.filter(
		(meeting) =>
			meeting.sentiment === "urgent" || meeting.sentiment === "contentious",
	);
	const highImportanceDecisions = meetings
		.flatMap((meeting) =>
			meeting.keyDecisions
				.filter((decision) => decision.importance === "high")
				.map((decision) => ({ meeting, decision })),
		)
		.slice(0, 5);
	const upcomingItems = meetings
		.flatMap((meeting) =>
			(meeting.upcomingItems ?? []).map((item) => ({ meeting, item })),
		)
		.slice(0, 5);
	if (
		notableSentiments.length === 0 &&
		highImportanceDecisions.length === 0 &&
		upcomingItems.length === 0
	) {
		return "";
	}
	const sentimentHtml =
		notableSentiments.length > 0
			? `
        <div style="margin-bottom: 16px;">
          <div style="font-weight: 600; color: #1a1a1a; margin-bottom: 8px;">Urgent and Contentious Updates</div>
          ${notableSentiments
						.map((meeting) => {
							const label =
								meeting.sentiment === "urgent" ? "Urgent" : "Contentious";
							return `
              <div style="font-size: 14px; color: #333; margin-bottom: 8px;">
                <strong>${label}</strong>: ${escapeHtml(meeting.title)} (${escapeHtml(meeting.municipalityName)}, ${escapeHtml(meeting.municipalityState)})
              </div>
            `;
						})
						.join("")}
        </div>
      `
			: "";
	const decisionsHtml =
		highImportanceDecisions.length > 0
			? `
        <div style="margin-bottom: 16px;">
          <div style="font-weight: 600; color: #1a1a1a; margin-bottom: 8px;">High-importance Decisions</div>
          ${highImportanceDecisions
						.map(
							({ meeting, decision }) => `
              <div style="font-size: 14px; color: #333; margin-bottom: 8px;">
                <strong>${escapeHtml(decision.title)}</strong> - ${escapeHtml(meeting.municipalityName)}
                <div style="color: #666;">${escapeHtml(decision.description)}</div>
              </div>
            `,
						)
						.join("")}
        </div>
      `
			: "";
	const upcomingHtml =
		upcomingItems.length > 0
			? `
        <div>
          <div style="font-weight: 600; color: #1a1a1a; margin-bottom: 8px;">Upcoming Items</div>
          ${upcomingItems
						.map(({ meeting, item }) => {
							const expectedDate = item.expectedDate
								? ` - ${escapeHtml(item.expectedDate)}`
								: "";
							return `
              <div style="font-size: 14px; color: #333; margin-bottom: 8px;">
                <strong>${escapeHtml(item.title)}</strong>${expectedDate}
                <div style="color: #666;">${escapeHtml(meeting.municipalityName)}</div>
              </div>
            `;
						})
						.join("")}
        </div>
      `
			: "";
	return `
    <div style="background-color: #fff7ed; border: 1px solid #fed7aa; border-radius: 8px; padding: 20px; margin-bottom: 24px;">
      <div class="section-title">Editorial Highlights</div>
      ${sentimentHtml}
      ${decisionsHtml}
      ${upcomingHtml}
    </div>
  `;
}
export function renderWeeklyMunicipalitySections(
	meetings: MeetingData[],
): string {
	const byMunicipality = meetings.reduce(
		(acc, meeting) => {
			const key = `${meeting.municipalityName}, ${meeting.municipalityState}`;
			if (!acc[key]) acc[key] = [];
			acc[key].push(meeting);
			return acc;
		},
		{} as Record<string, MeetingData[]>,
	);
	const municipalitySections = Object.entries(byMunicipality)
		.map(([municipality, municipalityMeetings]) => {
			const byTopic = municipalityMeetings.reduce(
				(acc, meeting) => {
					const topic = primaryTopicForMeeting(meeting);
					if (!acc[topic]) acc[topic] = [];
					acc[topic].push(meeting);
					return acc;
				},
				{} as Record<string, MeetingData[]>,
			);
			const topicSections = Object.entries(byTopic)
				.map(([topic, topicMeetings]) => {
					const meetingsHtml = topicMeetings.map(renderMeetingCard).join("");
					return `
            <div style="margin-bottom: 20px;">
              <h3 style="font-size: 15px; color: #495057; margin: 0 0 12px 0;">
                ${escapeHtml(topic)}
              </h3>
              ${meetingsHtml}
            </div>
          `;
				})
				.join("");
			return `
        <div style="margin-bottom: 32px;">
          <h2 style="font-size: 18px; color: #1a1a1a; margin-bottom: 16px; padding-bottom: 8px; border-bottom: 2px solid #FF6B4A;">
            ${escapeHtml(municipality)}
          </h2>
          ${topicSections}
        </div>
      `;
		})
		.join("");
	return `
    <div class="section-title">Updates by Municipality and Topic</div>
    ${municipalitySections}
  `;
}
