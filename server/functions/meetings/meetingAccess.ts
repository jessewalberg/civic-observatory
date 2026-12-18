import { getCurrentUser } from "../../lib/auth";
import type { Id } from "../../model";
import type { ServiceContext } from "../../procedure";
import { isCoveragePublic } from "../municipalities/coveragePublication";
import {
	toSafePublicMunicipality,
	withPublicCoverageBadge,
} from "../municipalities/publicCoverageBadge";

export async function getMeetingByLegacyId(
	ctx: ServiceContext,
	identifier: string,
) {
	try {
		return await ctx.data.find(identifier as Id<"meetings">);
	} catch {
		return null;
	}
}
export async function getFinalSummaryForMeeting(
	ctx: ServiceContext,
	meetingId: Id<"meetings">,
) {
	const summaries = await ctx.data
		.select("summaries")
		.orderBy(["meetingId", "_creationTime", "_id"])
		.where("meetingId", "=", meetingId)
		.all();
	return (
		summaries.find((summary) => (summary.kind ?? "summary") === "summary") ??
		null
	);
}
export async function canReadInternalCoverage(
	ctx: ServiceContext,
): Promise<boolean> {
	const caller = await getCurrentUser(ctx);
	return Boolean(caller?.isAdmin);
}
export async function getVisibleMunicipality(
	ctx: ServiceContext,
	municipalityId: Id<"municipalities">,
) {
	const municipality = await ctx.data.find(municipalityId);
	if (!municipality) return null;
	if (isCoveragePublic(municipality)) {
		return toSafePublicMunicipality(municipality);
	}
	if (await canReadInternalCoverage(ctx))
		return withPublicCoverageBadge(municipality);
	return null;
}
