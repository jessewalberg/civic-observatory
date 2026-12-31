import {
	ACCOUNT,
	at,
	docket,
	header,
	PROSE,
	status,
	text,
} from "./check-release-harness";
import type { Scenario } from "./check-release-rehearse";

const APPLY = ["apply"];
const broke = at("/", status(500));
const ran = (
	job: "success" | "failure" | "cancelled",
	block: "on" | "gone" = "on",
) => ({
	job,
	block,
	events: APPLY,
});
const green = ran("success");
const red = ran("failure");
const nothing = { job: "failure" as const, block: "on" as const, events: [] };

const refusals = [400, 403, 404, 409, 429, 500, 502, 503].map(
	(code): Scenario => ({
		name: `Which account the token reaches: Cloudflare answers ${code} in its own words${code >= 502 ? ", as a page" : ""}`,
		answers: {
			to: /^GET \/accounts$/,
			status: code,
			...(code >= 502 ? { html: true as const } : {}),
		},
		ends: nothing,
		says: `Which account the token reaches: HTTP ${code}${code >= 502 ? "" : ", error 10042"}: `,
	}),
);

const unreadable = (
	[
		["is null", null],
		["is a text", PROSE],
		[
			"is full of another's",
			[{ id: PROSE, name: PROSE, account: { id: ACCOUNT } }],
		],
	] as [string, unknown][]
).map(
	([what, result]): Scenario => ({
		name: `the accounts' answer ${what}`,
		answers: { to: /^GET \/accounts$/, status: 200, result },
		ends: nothing,
		says:
			what === "is full of another's"
				? "The account's ID is unreadable"
				: "must reach exactly one account",
	}),
);

export const SCENARIOS: Scenario[] = [
	{
		name: "a release",
		ends: green,
		says: [
			"the zone still blocks /_serverFn",
			"\nDeploy · production\nLoading stack state\nPlan ready (1.2s)\nPlan: 3 to create, 13 binding changes\n[Database] create\n[Website/SIGNUP_CLIENT_KEY] create\n[Website/Access] noop\n[Website] creating\nDone: 3 succeeded (24.0s)\nAlchemy: ",
			" lines are not shown here; it ended with 0.",
		],
	},
	{
		name: "the live check fails",
		liveBreaks: broke,
		ends: red,
		says: "/ answered 500",
	},
	{
		name: "the live site serves another commit",
		liveBreaks: at("/api/health", header("x-commit-sha", "3".repeat(40))),
		ends: red,
		says: "never answered",
	},
	{
		name: "the zone adds its script to the live pages",
		liveBreaks: at(
			"/",
			text(
				"</body>",
				'<script src="https://static.cloudflareinsights.com/beacon.min.js"></script></body>',
			),
		),
		ends: red,
		says: "something of Cloudflare's is in it",
	},
	{
		name: "the apply fails: the check is not run",
		failedApply: true,
		ends: red,
		says: [
			"Failed: 2 succeeded, 1 failed, 1 skipped (24.0s)",
			" lines are not shown here; it ended with 1.",
			"What Alchemy said is not public",
		],
	},
	{
		name: "the apply is cancelled in the middle of a line",
		cancelIn: "apply",
		ends: ran("cancelled"),
		says: "[Database] create",
	},
	{
		name: "cancelled after the apply",
		cancelAfter: "Deploy production",
		ends: ran("cancelled"),
	},
	{
		name: "the block is gone: the run ends red and changes nothing of its own",
		block: "gone",
		ends: ran("failure", "gone"),
		says: "THE ZONE'S BLOCK IS GONE",
	},
	{
		name: "the zone answers nothing",
		block: "down",
		ends: red,
		says: "never answered",
	},
	{
		name: "the zone challenges where it blocked",
		block: "challenges the old path",
		ends: red,
		says: "answered 403: THE ZONE'S BLOCK IS GONE, or is not what answers",
	},
	{
		name: "the zone challenges the runner",
		challenged: true,
		ends: red,
		says: "never answered",
	},
	{
		name: "the deploy token reaches two accounts",
		twoAccounts: true,
		ends: nothing,
		says: "must reach exactly one account",
	},
	{
		name: "the deploy token is refused",
		refused: true,
		ends: nothing,
		says: "Which account the token reaches: HTTP 403, error 10000: the token is not allowed this, or is not valid",
	},
	{
		name: "a release with sign-up open and another release of the data",
		liveBreaks: at("/api/health", text('"signup":"closed"', '"signup":"open"')),
		ends: green,
	},
	{
		name: "a release whose data is too little",
		liveBreaks: docket({ items: 12 }),
		ends: red,
		says: "has 12 items, fewer than 300",
	},
	...refusals,
	...unreadable,
];
