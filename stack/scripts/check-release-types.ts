import {
	ACCOUNT,
	type Breaks,
	DATABASE,
	EMAIL,
	PROSE,
	TOKEN_ID,
	ZONE,
} from "./check-release-harness";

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

export interface Scenario {
	name: string;
	block?: "gone" | "down" | "challenges the old path";
	challenged?: true;
	liveBreaks?: Breaks;
	twoAccounts?: true;
	refused?: true;
	failedApply?: true;
	cancelAfter?: string;
	cancelIn?: "apply";
	answers?: { to: RegExp; status: number; html?: true; result?: unknown };
	ends: {
		job: "success" | "failure" | "cancelled";
		block: "on" | "gone";
		events: string[];
	};
	says?: string | string[];
}

export interface State {
	block: boolean;
	events: string[];
	wrong: string[];
	interrupted: boolean;
	killStep?: () => void;
}

export const CLI = `const say = (text, level = "INFO") => console.log("[13:39:47.381] " + level + ": " + text);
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
console.log("https://${ZONE}.example/${EMAIL}");
console.log("::set-env name=PATH::/elsewhere");
console.log("::add-mask::vrooplex");
console.log("[13:39:47.381] INFO: ::warning::vrooplex");
console.error("Authorization: Bearer " + process.env.CLOUDFLARE_API_TOKEN);
console.error(new Error("${PROSE}").stack);
const answer = await fetch(process.env.REHEARSAL_ALCHEMY, { method: "POST", body: JSON.stringify({ arguments: process.argv.slice(2), token: process.env.CLOUDFLARE_API_TOKEN, account: process.env.CLOUDFLARE_ACCOUNT_ID }) });
console.error("\\nerror: PUT https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/workers: " + await answer.text());
if (answer.ok) say("Done: 3 succeeded (24.0s)");
else say("Failed: 2 succeeded, 1 failed, 1 skipped (24.0s)", "ERROR");
process.stdout.write("no end of line ${ZONE} ${PROSE}");
process.exitCode = answer.ok ? 0 : 1;
`;
