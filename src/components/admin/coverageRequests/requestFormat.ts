import type { CoverageRequest } from "./requestTypes";

export function getRequestStats(requests: CoverageRequest[]) {
	return {
		total: requests.length,
		requested: requests.filter((request) => request.status === "requested")
			.length,
		high: requests.filter((request) => request.priority === "high").length,
		seeded: requests.filter((request) => Boolean(request.seededMunicipalityId))
			.length,
		active: requests.filter((request) => request.status === "active").length,
	};
}

export function formatDate(value: number) {
	return new Date(value).toLocaleDateString(undefined, {
		month: "short",
		day: "numeric",
		year: "numeric",
	});
}
