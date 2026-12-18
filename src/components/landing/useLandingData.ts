import { useRead } from "@/lib/data";
import { getLandingSetupCta } from "@/lib/landingConversion";
import { usePublicAuthState } from "@/lib/publicAuth";
import { buildSourceProofExamples } from "@/lib/sourceProof";
import { api } from "../../../server/api";

export function useLandingData() {
	const { isAuthenticated } = usePublicAuthState();
	const primarySetupCta = getLandingSetupCta(isAuthenticated);
	const recentSummaries = useRead(
		api.functions.summaries.queries.getRecentSummaries,
		{
			limit: 6,
		},
	);
	const sourceProofExamples = buildSourceProofExamples(recentSummaries ?? []);
	const isLoadingSourceProof = recentSummaries === undefined;
	return { primarySetupCta, sourceProofExamples, isLoadingSourceProof };
}

export type LandingView = ReturnType<typeof useLandingData>;
