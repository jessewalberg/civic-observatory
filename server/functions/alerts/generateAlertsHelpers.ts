import type { Doc, Id } from "../../model";
import type { ServiceContext } from "../../procedure";
import type { SubscriptionAlertKind } from "../subscriptions/matching";

export async function hasExistingAlertFor(
	ctx: ServiceContext,
	{
		subscription,
		summaryId,
		meetingId,
		alertKind,
	}: {
		subscription: Doc<"subscriptions">;
		summaryId: Id<"summaries">;
		meetingId: Id<"meetings">;
		alertKind: SubscriptionAlertKind;
	},
): Promise<boolean> {
	const existing = await ctx.data
		.select("alerts")
		.orderBy(["subscriptionId", "summaryId", "_creationTime", "_id"])
		.where("subscriptionId", "=", subscription._id)
		.where("summaryId", "=", summaryId)
		.one();
	const existingAgendaPreview =
		alertKind === "agenda_preview"
			? await ctx.data
					.select("alerts")
					.orderBy([
						"subscriptionId",
						"meetingId",
						"kind",
						"_creationTime",
						"_id",
					])
					.where("subscriptionId", "=", subscription._id)
					.where("meetingId", "=", meetingId)
					.where("kind", "=", alertKind)
					.one()
			: null;
	return Boolean(existing || existingAgendaPreview);
}
