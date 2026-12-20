import type { Doc } from "../../../../server/model";

export type CoverageRequest = Doc<"coverageRequests">;

export type CoverageRequestStatus = CoverageRequest["status"];

export type CoverageRequestPriority = CoverageRequest["priority"];
