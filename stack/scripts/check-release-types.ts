import {
	ACCOUNT,
	type Breaks,
	DATABASE,
	EMAIL,
	NEW,
	OLD,
	PROSE,
	SUBDOMAIN,
	TOKEN_ID,
	ZONE,
} from "./check-release-harness";
import { GIVE_BACK_STEP, MOVE_STEP } from "./cloudflare-api";

export interface Step {
	id?: string;
	name?: string;
	uses?: string;
	with?: Record<string, unknown>;
	run?: string;
	if?: string;
	env?: Record<string, string>;
}

export interface Workflow {
	on: Record<string, { branches?: string[]; paths?: string[] } | null>;
	permissions?: Record<string, string>;
	jobs: Record<
		string,
		{
			if?: string;
			"runs-on"?: string | string[];
			environment?: string | { name: string; url?: string };
			permissions?: Record<string, string>;
			concurrency?: { group: string; "cancel-in-progress": boolean };
			defaults?: { run?: Record<string, string> };
			env?: Record<string, string>;
			steps: Step[];
		}
	>;
}
export type Job = Workflow["jobs"][string];

export interface Past {
	ends: string | null;
	status?: string;
	move?: string;
	back?: string;
	neverBegan?: true;
	lostIn?: string;
	stops?: "in the queue" | "in its setup" | "where it was lost";
	ago: number;
	noEnd?: true;
	renamed?: true;
}

export const EARLY: Past = {
	ends: "failure",
	move: "skipped",
	back: "success",
	ago: 2,
};
export const LOST: Past = {
	ends: "failure",
	move: "success",
	lostIn: "Deploy production",
	ago: 90,
};
export const GAVE_BACK: Past = {
	ends: "failure",
	move: "success",
	back: "success",
	ago: 2,
};
export const UNCONFIRMED: Past = { ...GAVE_BACK, back: "failure", ago: 5 };
export const FINISHED: Past = {
	ends: "success",
	move: "success",
	back: "skipped",
	ago: 600,
};

export interface Scenario {
	name: string;
	byHandRead?: true;
	holder?: string;
	finishedRuns?: number;
	successes?: "unlisted" | "unnumbered" | "before the first";
	earlierAttempts?: readonly Past[];
	otherRuns?: readonly (readonly Past[])[];
	unlisted?: readonly number[];
	list?: "empty" | "cut short" | "without its second page" | "lags";
	jobsList?: "cut short" | "unreadable";
	githubHiccups?: number;
	block?: "gone" | "down" | "challenges the old path";
	downAtGiveBack?: true;
	challenged?: true;
	loadAfter?:
		| number
		| "never"
		| "too few"
		| "of another commit"
		| "another's report"
		| "half stated";
	loadedAgain?: "before the move" | "after the move";
	devBreaks?: Breaks;
	liveBreaks?: Breaks;
	twoAccounts?: true;
	zoneElsewhere?: true;
	heldTwice?: true;
	subdomain?: string;
	refused?: true;
	byHand?: {
		before: " move" | " restore" | ' "$CHECK_MODE"';
		holder?: string;
		detaches?: true;
		deletes?: string;
		blockGone?: true;
	};
	moveRefused?: true;
	listingLag?: number;
	lateCalls?: "move" | "give-back" | "first move" | "first give-back";
	pending?: string;
	failedApply?: number;
	hiccups?: number;
	cancelAfter?: string;
	cancelIn?: "move" | "wait" | "apply";
	answers?: { to: RegExp; status: number; html?: true; result?: unknown };
	githubAnswers?: { to: RegExp; status: number; html?: true };
	ends: {
		job: "success" | "failure" | "cancelled";
		holder: string | undefined;
		block: "on" | "gone";
		events: string[];
		gaveBack: boolean;
	};
	says?: string | string[];
}

export interface State {
	holder: string | undefined;
	block: boolean;
	late: string[];
	githubHiccups: number;
	stale: number;
	staleHolder: string | undefined;
	workers: Set<string>;
	devOn: boolean;
	asks: number;
	moved: boolean;
	events: string[];
	hiccups: number;
	wrong: string[];
	gaveBack: boolean;
	interrupted: boolean;
	killStep?: () => void;
}

export const CLI = `const declared = process.env.PRODUCTION_DOMAIN ?? "managed";
const say = (text, level = "INFO") => console.log("[13:39:47.381] " + level + ": " + text);
say("Deploy · production");
say("Loading stack state");
say("Plan ready (1.2s)");
say("\\u001b[1mPlan:\\u001b[0m 3 to create, 13 binding changes");
say("[Database] create");
say("[Website/SIGNUP_CLIENT_KEY] create");
say("[Website/Access] noop");
say("[Website] creating");
say("Deploy · vrooplex");
say("Loading stack state ${PROSE}");
say("Plan: 3 to create, ${PROSE}");
say("Plan: 3 to vrooplex");
say("[vrooplex] create");
say("[Website/QUIMBLETON] create");
say("[Website] fail — ${PROSE}", "ERROR");
say("[Website] creating (${PROSE})");
say("Bootstrapping state store 'krell'");
say("${PROSE}");
console.log("  vrooplex: ${PROSE}");
console.log("${PROSE}");
console.log("Loading stack state");
console.log("account ${ACCOUNT}, database ${DATABASE}, token ${TOKEN_ID}");
console.log("https://${NEW}.${SUBDOMAIN}.workers.dev and ${EMAIL}");
console.log("::set-env name=PATH::/elsewhere");
console.log("::add-mask::vrooplex");
console.log("[13:39:47.381] INFO: ::warning::vrooplex");
console.error("Authorization: Bearer " + process.env.CLOUDFLARE_API_TOKEN);
console.error(new Error("${PROSE}").stack);
const answer = await fetch(process.env.REHEARSAL_ALCHEMY, { method: "POST", body: JSON.stringify({ declared, arguments: process.argv.slice(2), token: process.env.CLOUDFLARE_API_TOKEN, account: process.env.CLOUDFLARE_ACCOUNT_ID }) });
console.error("\\nerror: PUT https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/workers: " + await answer.text());
if (answer.ok) say("Done: 3 succeeded (24.0s)");
else say("Failed: 2 succeeded, 1 failed, 1 skipped (24.0s)", "ERROR");
process.stdout.write("no end of line ${ZONE} ${PROSE}");
process.exitCode = answer.ok ? 0 : 1;
`;

export const minutesAgo = (minutes: number) =>
	new Date(Date.now() - minutes * 60_000).toISOString();

export const recordOf = (past: Past) => ({
	status: past.ends ? "completed" : (past.status ?? "in_progress"),
	conclusion: past.ends,
	created_at: minutesAgo(past.ago + 30),
	run_started_at: minutesAgo(past.ago + 25),
	updated_at: minutesAgo(past.ago),
	actor: { email: EMAIL, login: PROSE },
	name: PROSE,
	display_title: PROSE,
	head_commit: { message: PROSE, author: { name: PROSE, email: EMAIL } },
});

export function jobOf(job: Job, past: Past) {
	const when = minutesAgo(past.ago);
	let lost = false;
	const steps = [
		"Set up job",
		...job.steps.map(({ name, run, uses }) => name ?? `Run ${run ?? uses}`),
		"Complete job",
	].map((name, i) => {
		const lostHere =
			!lost && past.lostIn !== undefined && name.startsWith(past.lostIn);
		if (lost || lostHere) {
			lost = true;
			return {
				name,
				number: i + 1,
				status: lostHere ? "in_progress" : "queued",
				conclusion: null,
				started_at: lostHere ? when : null,
				completed_at: null,
			};
		}
		return {
			name,
			number: i + 1,
			status: "completed",
			conclusion:
				name === MOVE_STEP
					? (past.move ?? "skipped")
					: name === GIVE_BACK_STEP
						? (past.back ?? "skipped")
						: "success",
			started_at: name === MOVE_STEP && past.neverBegan ? null : when,
			completed_at: when,
		};
	});
	if (past.renamed)
		for (const step of steps)
			if (step.name !== MOVE_STEP && step.name !== GIVE_BACK_STEP)
				step.name = PROSE;
	return {
		name: PROSE,
		runner_name: PROSE,
		status: past.noEnd ? "in_progress" : "completed",
		conclusion: past.noEnd ? null : past.ends,
		started_at: minutesAgo(past.ago + 20),
		completed_at: past.noEnd ? null : when,
		steps:
			past.stops === "in the queue"
				? []
				: past.stops === "in its setup"
					? [{ ...steps[0], conclusion: "failure" }]
					: past.stops === "where it was lost"
						? steps.filter(({ status: is }) => is !== "queued")
						: steps,
	};
}

export const safeCheck = (state: State) => {
	if (state.holder === OLD && !state.block)
		state.wrong.push("the old Worker serves without the block");
};
