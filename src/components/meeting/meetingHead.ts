import { formatMeetingDate } from "@/lib/meetingDates";
import { isMeetingIndexable } from "@/lib/meetingIndexability";
import { meetingPath, municipalityPath } from "@/lib/publicUrls";
import {
	canonicalLink,
	canonicalUrl,
	generateBreadcrumbJsonLd,
	generateMeetingJsonLd,
	NOINDEX_ROBOTS,
} from "@/lib/seo";
import { type MeetingData, meetingTypeLabels } from "./meetingModel";

export function buildMeetingHead(meeting: MeetingData | null | undefined) {
	if (!meeting) {
		return {
			meta: [
				{ title: "Meeting Not Found | Civic Observatory" },
				{ name: "robots", content: NOINDEX_ROBOTS },
			],
		};
	}
	const typeLabel =
		meetingTypeLabels[meeting.meetingType] ?? meeting.meetingType;
	const date = new Date(meeting.meetingDate);
	const formattedDate = formatMeetingDate(meeting.meetingDate);
	const description = meeting.summary?.executiveSummary
		? meeting.summary.executiveSummary.slice(0, 160) +
			(meeting.summary.executiveSummary.length > 160 ? "..." : "")
		: `${typeLabel} meeting from ${meeting.municipality?.name || "local government"} on ${formattedDate}`;
	const title = `${meeting.title} | Civic Observatory`;
	const municipalityName = meeting.municipality?.name || "Local Government";
	const meetingUrl = canonicalUrl(meetingPath(meeting));
	const sourceUrl = meeting.summary?.sourceUrl ?? meeting.sourceUrl;
	const indexable = isMeetingIndexable(meeting);
	const breadcrumbJsonLd = meeting.municipality
		? generateBreadcrumbJsonLd([
				{ name: "Explore", url: canonicalUrl("/explore") },
				{
					name: meeting.municipality.name,
					url: canonicalUrl(municipalityPath(meeting.municipality)),
				},
				{ name: meeting.title, url: meetingUrl },
			])
		: null;
	return {
		meta: [
			{ title },
			{ name: "description", content: description },
			...(indexable ? [] : [{ name: "robots", content: NOINDEX_ROBOTS }]),
			// Open Graph
			{ property: "og:title", content: meeting.title },
			{ property: "og:description", content: description },
			{ property: "og:type", content: "article" },
			{ property: "og:site_name", content: "Civic Observatory" },
			// Twitter Card
			{ name: "twitter:card", content: "summary" },
			{ name: "twitter:title", content: meeting.title },
			{ name: "twitter:description", content: description },
			// Article metadata
			{ property: "article:published_time", content: date.toISOString() },
			{ property: "article:section", content: typeLabel },
			{ property: "article:tag", content: municipalityName },
		],
		scripts: [
			{
				type: "application/ld+json",
				children: JSON.stringify(
					generateMeetingJsonLd({
						title: meeting.title,
						description,
						datePublished: new Date(
							meeting._creationTime ?? meeting.meetingDate,
						).toISOString(),
						meetingDate: date.toISOString(),
						municipality: {
							name: municipalityName,
							state: meeting.municipality?.state || "",
						},
						meetingType: typeLabel,
						url: meetingUrl,
						sourceUrl,
						topics: meeting.summary?.topics,
					}),
				),
			},
			...(breadcrumbJsonLd
				? [
						{
							type: "application/ld+json",
							children: JSON.stringify(breadcrumbJsonLd),
						},
					]
				: []),
		],
		links: [canonicalLink(meetingPath(meeting))],
	};
}
