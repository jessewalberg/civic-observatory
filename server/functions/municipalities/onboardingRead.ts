import type { Doc } from "../../model";
import type { ServiceContext } from "../../procedure";
import { getCoverageStatus } from "./coveragePublication";
import { buildMunicipalityOnboardingChecklist } from "./onboardingChecklist";

export async function readOnboardingChecklistRow(
	ctx: ServiceContext,
	municipality: Doc<"municipalities">,
	now: number,
) {
	const [latestValidation, scrapeJobs, meetings] = await Promise.all([
		ctx.data
			.select("scraperValidationRuns")
			.orderBy(["municipalityId", "createdAt", "_creationTime", "_id"])
			.where("municipalityId", "=", municipality._id)
			.direction("desc")
			.one(),
		ctx.data
			.select("scrapeJobs")
			.orderBy(["municipalityId", "_creationTime", "_id"])
			.where("municipalityId", "=", municipality._id)
			.direction("desc")
			.limit(5),
		ctx.data
			.select("meetings")
			.orderBy(["municipalityId", "_creationTime", "_id"])
			.where("municipalityId", "=", municipality._id)
			.all(),
	]);
	const summaries = await Promise.all(
		meetings.map((meeting) =>
			ctx.data
				.select("summaries")
				.orderBy(["meetingId", "_creationTime", "_id"])
				.where("meetingId", "=", meeting._id)
				.one(),
		),
	);
	return buildMunicipalityOnboardingChecklist({
		now,
		municipality: {
			id: municipality._id,
			name: municipality.name,
			state: municipality.state,
			meetingsPageUrl: municipality.meetingsPageUrl ?? null,
			platform: municipality.platform,
			coverageStatus: getCoverageStatus(municipality),
			coverageStatusReason: municipality.coverageStatusReason ?? null,
			coverageStatusOverrideReason:
				municipality.coverageStatusOverrideReason ?? null,
			coverageStatusUpdatedAt: municipality.coverageStatusUpdatedAt ?? null,
			isActive: municipality.isActive,
			isVerified: municipality.isVerified,
		},
		latestValidation: latestValidation
			? {
					status: latestValidation.status,
					createdAt: latestValidation.createdAt,
					stats: {
						meetingsFound: latestValidation.stats.meetingsFound,
					},
					checks: latestValidation.checks.map((check) => ({
						name: check.name,
						status: check.status,
						message: check.message,
					})),
				}
			: null,
		scrapeJobs: scrapeJobs.map((job) => ({
			status: job.status,
			createdAt: job.createdAt,
			completedAt: job.completedAt ?? null,
			meetingsFound: job.meetingsFound ?? null,
			errors: job.errors ?? null,
		})),
		meetings: meetings.map((meeting) => ({
			id: meeting._id,
			status: meeting.status,
		})),
		summaries: summaries.flatMap((summary) =>
			summary
				? [
						{
							meetingId: summary.meetingId,
							createdAt: summary.createdAt,
						},
					]
				: [],
		),
	});
}
export function onboardingStatusRank(status: string): number {
	const rank: Record<string, number> = {
		failed: 0,
		"next-action": 1,
		blocked: 2,
		completed: 3,
	};
	return rank[status] ?? 4;
}
