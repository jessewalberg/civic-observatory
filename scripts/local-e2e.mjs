import fs from "node:fs";
import { createContext } from "./smoke-local/context.mjs";
import {
	mailRecoveryAndVerification,
	signInAgain,
} from "./smoke-local/steps-account.mjs";
import {
	bootstrapWorker,
	coverageAndSubscription,
	outboundDisabled,
	signUpAndIsolation,
} from "./smoke-local/steps-core.mjs";
import {
	jobFailureReporting,
	workerKillRecovery,
} from "./smoke-local/steps-jobs.mjs";
import {
	sourceNetworkGuards,
	uploadsAndScrape,
} from "./smoke-local/steps-sources.mjs";
import {
	stripeMissingMapping,
	stripeWebhooks,
	transactionConflicts,
} from "./smoke-local/steps-store.mjs";

const t = createContext();
try {
	await bootstrapWorker(t);
	await signUpAndIsolation(t);
	await coverageAndSubscription(t);
	await outboundDisabled(t);
	await uploadsAndScrape(t);
	await sourceNetworkGuards(t);
	await jobFailureReporting(t);
	await workerKillRecovery(t);
	await transactionConflicts(t);
	await stripeWebhooks(t);
	await stripeMissingMapping(t);
	await mailRecoveryAndVerification(t);
	await signInAgain(t);
	console.log(
		"NOT RUN unit tests, paid AI/OCR, real mail delivery, external checkout/portal, remote staging deployment/reachability, production changes or browser interaction",
	);
} finally {
	t.slow.release?.();
	if (t.worker) await t.worker.close();
	fs.rmSync(t.state, { recursive: true, force: true });
}
