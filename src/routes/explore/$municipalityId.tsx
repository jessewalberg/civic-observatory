import {
	createFileRoute,
	Link,
	notFound,
	redirect,
} from "@tanstack/react-router";
import { ArrowLeft, FileText } from "lucide-react";
import { motion } from "motion/react";
import { MeetingEmptyState } from "@/components/explore/municipality/MeetingEmptyState";
import { MeetingFilterBar } from "@/components/explore/municipality/MeetingFilterBar";
import { MeetingList } from "@/components/explore/municipality/MeetingList";
import { MeetingLoadingList } from "@/components/explore/municipality/MeetingLoadingList";
import { MeetingResultCount } from "@/components/explore/municipality/MeetingResultCount";
import { MunicipalityHeader } from "@/components/explore/municipality/MunicipalityHeader";
import { MunicipalitySubscriptionModal } from "@/components/explore/municipality/MunicipalitySubscriptionModal";
import { MEETING_SKELETON_KEYS } from "@/components/explore/municipality/municipalityDetailConstants";
import { RecentSummariesSection } from "@/components/explore/municipality/RecentSummariesSection";
import { useMunicipalityDetailData } from "@/components/explore/municipality/useMunicipalityDetailData";
import { useMunicipalityDetailState } from "@/components/explore/municipality/useMunicipalityDetailState";
import { MeetingCardSkeleton } from "@/components/MeetingCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiClient } from "@/lib/apiClient";
import { failDataLoader } from "@/lib/publicDataLoader";
import { municipalityPath, publicIdentifier } from "@/lib/publicUrls";
import {
	canonicalLink,
	generateMunicipalityJsonLd,
	NOINDEX_ROBOTS,
} from "@/lib/seo";
import { api } from "../../../server/api";

export const Route = createFileRoute("/explore/$municipalityId")({
	component: MunicipalityDetailPage,
	loader: async ({ params }) => {
		try {
			const municipality = await apiClient.request(
				api.functions.municipalities.queries.getByIdentifier,
				{
					identifier: params.municipalityId,
				},
			);
			if (
				municipality &&
				params.municipalityId !== publicIdentifier(municipality)
			) {
				throw redirect({
					to: "/explore/$municipalityId",
					params: { municipalityId: publicIdentifier(municipality) },
					statusCode: 301,
					replace: true,
				});
			}
			if (!municipality) {
				throw notFound();
			}
			const recentSummaries = (
				await apiClient.request(
					api.functions.meetings.queries.listRecentSummariesByMunicipality,
					{ municipalityId: municipality._id },
				)
			).map((meeting) => ({
				_id: meeting._id,
				slug: meeting.slug,
				title: meeting.title,
				meetingDate: meeting.meetingDate,
			}));
			return { municipality, recentSummaries };
		} catch (error) {
			failDataLoader(error);
		}
	},
	notFoundComponent: MunicipalityNotFoundPage,
	head: ({ loaderData }) => {
		const municipality = loaderData?.municipality;
		if (!municipality) {
			return {
				meta: [
					{ title: "Municipality Not Found | Civic Observatory" },
					{ name: "robots", content: NOINDEX_ROBOTS },
				],
			};
		}
		const location = municipality.county
			? `${municipality.county}, ${municipality.state}`
			: municipality.state;
		const populationText = municipality.population
			? ` with ${municipality.population.toLocaleString()} residents`
			: "";
		const description = `Browse municipal meeting summaries from ${municipality.name}, ${location}${populationText}. Stay informed about local government decisions.`;
		const title = `${municipality.name}, ${municipality.state} | Civic Observatory`;
		return {
			meta: [
				{ title },
				{ name: "description", content: description },
				// Open Graph
				{
					property: "og:title",
					content: `${municipality.name} Municipal Meetings`,
				},
				{ property: "og:description", content: description },
				{ property: "og:type", content: "website" },
				{ property: "og:site_name", content: "Civic Observatory" },
				// Twitter Card
				{ name: "twitter:card", content: "summary" },
				{
					name: "twitter:title",
					content: `${municipality.name} Municipal Meetings`,
				},
				{ name: "twitter:description", content: description },
				// Geo
				{ name: "geo.region", content: `US-${municipality.state}` },
				{ name: "geo.placename", content: municipality.name },
			],
			scripts: [
				{
					type: "application/ld+json",
					children: JSON.stringify(
						generateMunicipalityJsonLd({
							name: municipality.name,
							state: municipality.state,
							websiteUrl: municipality.websiteUrl,
							description,
						}),
					),
				},
			],
			links: [canonicalLink(municipalityPath(municipality))],
		};
	},
});
function MunicipalityDetailPage() {
	const { municipalityId } = Route.useParams();
	const loaderData = Route.useLoaderData();
	const v0 = useMunicipalityDetailState({ municipalityId, loaderData });
	const v1 = useMunicipalityDetailData(v0);
	const view = { ...v0, ...v1 };
	const { recentSummaries, municipality, user, meetingsData, isLoading } = view;
	if (isLoading) {
		return <MunicipalityDetailSkeleton />;
	}
	if (municipality === null) {
		return <MunicipalityNotFoundPage />;
	}
	return (
		<div className="min-h-screen bg-background">
			{/* Header */}
			<MunicipalityHeader view={view} municipality={municipality} />

			{recentSummaries.length > 0 && <RecentSummariesSection view={view} />}

			{/* Filters */}
			<MeetingFilterBar view={view} />

			{/* Meeting List */}
			<div className="container mx-auto px-4 py-8">
				{/* Results count */}
				{meetingsData && (
					<MeetingResultCount view={view} meetingsData={meetingsData} />
				)}

				{/* Loading State */}
				{meetingsData === undefined && <MeetingLoadingList />}

				{/* Empty State */}
				{meetingsData && meetingsData.meetings.length === 0 && (
					<MeetingEmptyState view={view} />
				)}

				{/* Meeting List */}
				{meetingsData && meetingsData.meetings.length > 0 && (
					<MeetingList view={view} meetingsData={meetingsData} />
				)}
			</div>

			{/* Subscription Modal */}
			{user && municipality && (
				<MunicipalitySubscriptionModal
					view={view}
					municipality={municipality}
				/>
			)}
		</div>
	);
}
function MunicipalityNotFoundPage() {
	return (
		<div className="min-h-screen bg-background flex items-center justify-center">
			<motion.div
				initial={{ opacity: 0, y: 20 }}
				animate={{ opacity: 1, y: 0 }}
				className="text-center"
			>
				<div className="rounded-full bg-muted p-4 mb-4 mx-auto w-fit">
					<FileText className="h-8 w-8 text-muted-foreground" />
				</div>
				<h1 className="font-display text-2xl font-bold text-foreground mb-2">
					Municipality not found
				</h1>
				<p className="text-muted-foreground mb-6">
					The municipality you're looking for doesn't exist.
				</p>
				<Link to="/explore">
					<Button variant="outline">
						<ArrowLeft className="h-4 w-4 mr-2" />
						Back to Explore
					</Button>
				</Link>
			</motion.div>
		</div>
	);
}
function MunicipalityDetailSkeleton() {
	return (
		<div className="min-h-screen bg-background">
			{/* Header Skeleton */}
			<div className="border-b border-border bg-surface/50">
				<div className="container mx-auto px-4 py-8">
					<Skeleton className="h-4 w-32 mb-6" />
					<div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-4">
						<div className="space-y-3">
							<Skeleton className="h-10 w-64" />
							<div className="flex items-center gap-4">
								<Skeleton className="h-5 w-32" />
								<Skeleton className="h-5 w-24" />
								<Skeleton className="h-5 w-20" />
							</div>
						</div>
						<div className="flex items-center gap-2">
							<Skeleton className="h-9 w-24" />
							<Skeleton className="h-9 w-28" />
						</div>
					</div>
				</div>
			</div>

			{/* Filters Skeleton */}
			<div className="border-b border-border">
				<div className="container mx-auto px-4 py-4">
					<div className="flex items-center gap-3">
						<Skeleton className="h-5 w-28" />
						<Skeleton className="h-10 w-[200px]" />
					</div>
				</div>
			</div>

			{/* Content Skeleton */}
			<div className="container mx-auto px-4 py-8">
				<Skeleton className="h-4 w-40 mb-6" />
				<div className="space-y-4">
					{MEETING_SKELETON_KEYS.map((key) => (
						<MeetingCardSkeleton key={key} />
					))}
				</div>
			</div>
		</div>
	);
}
