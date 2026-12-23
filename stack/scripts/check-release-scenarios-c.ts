import {
	ACCOUNT,
	at,
	docket,
	HOST,
	NEW,
	OLD,
	PROSE,
	STRANGER,
	text,
} from "./check-release-harness";
import {
	EARLY,
	FINISHED,
	GAVE_BACK,
	LOST,
	type Scenario,
	UNCONFIRMED,
} from "./check-release-rehearse";
import {
	ALL,
	back,
	before,
	broke,
	green,
	nothing,
	undone,
} from "./check-release-scenarios-a";

export const SCENARIOS_C: Scenario[] = [
	{
		name: "the domain is moved by hand before the run moves it: the run gives back nothing it has not moved",
		holder: OLD,
		byHand: { before: " move", holder: NEW },
		ends: {
			job: "failure",
			holder: NEW,
			block: "on",
			events: before,
			gaveBack: true,
		},
		says: [
			"civicobservatory.com is not on Worker civic-observatory",
			"Nothing to give back: this run has not moved civicobservatory.com",
		],
	},
	{
		name: "the new Worker is deleted by hand before the move: the move is never asked",
		holder: OLD,
		byHand: { before: " move", deletes: NEW },
		ends: undone(before),
		says: [
			"Whether Worker civic-docket-production is there: HTTP 404, error 10007: there is no such thing",
			"Nothing to give back: this run has not moved civicobservatory.com",
		],
	},
	{
		name: "somebody takes the block away before the move: nothing is moved",
		holder: OLD,
		byHand: { before: " move", blockGone: true },
		ends: {
			job: "failure",
			holder: OLD,
			block: "gone",
			events: before,
			gaveBack: true,
		},
		says: "Refusing: the block on /_serverFn is gone. Nothing was moved.",
	},
	{
		name: "the new Worker is wrong on workers.dev",
		holder: OLD,
		devBreaks: broke,
		ends: undone(before),
		says: "Nothing to give back",
	},
	{
		name: "the first apply fails",
		holder: OLD,
		failedApply: 1,
		ends: undone(before),
		says: [
			"Nothing to give back",
			"Failed: 2 succeeded, 1 failed, 1 skipped (24.0s)",
			" lines are not shown here; it ended with 1.",
			"What Alchemy said is not public",
		],
	},
	...(
		[
			["Which account the token reaches", /^GET \/accounts$/, nothing(OLD)],
			["Who holds the domain", /^GET .*\/workers\/domains$/, nothing(OLD)],
			["The account's workers.dev name", /\/workers\/subdomain$/, nothing(OLD)],
			[
				"Whether Worker civic-docket-production is there",
				/\/settings$/,
				undone(before),
			],
			["Which zone the domain is in", /^GET \/zones$/, undone(before)],
			[
				"Moving the domain",
				/^PUT .*civic-docket-production\/domains\/records$/,
				undone([...before, ...back]),
			],
			[
				"Giving the domain back",
				/^PUT .*civic-observatory\/domains\/records$/,
				{ ...undone(ALL), holder: NEW },
			],
		] as [string, RegExp, Scenario["ends"]][]
	).flatMap(([call, to, ends]) =>
		[400, 403, 404, 409, 429, 500, 502, 503].map(
			(code): Scenario => ({
				name: `${call}: Cloudflare answers ${code} in its own words${code >= 502 ? ", as a page" : ""}`,
				holder: OLD,
				liveBreaks: call.startsWith("Giving") ? broke : undefined,
				answers: {
					to,
					status: code,
					...(code >= 502 ? { html: true as const } : {}),
				},
				ends,
				says: `${call}: HTTP ${code}${code >= 502 ? "" : ", error 10042"}: `,
			}),
		),
	),
	...(
		[
			["is null", null],
			["is a text", PROSE],
			[
				"is full of another's",
				[
					{
						id: PROSE,
						hostname: HOST,
						service: PROSE,
						zone_id: PROSE,
						account: { id: ACCOUNT, name: PROSE },
						subdomain: PROSE,
					},
				],
			],
		] as [string, unknown][]
	).flatMap(([what, result]): Scenario[] => [
		{
			name: `the accounts' answer ${what}`,
			holder: OLD,
			answers: { to: /^GET \/accounts$/, status: 200, result },
			ends: nothing(OLD),
			says:
				what === "is full of another's"
					? "The account's ID is unreadable"
					: "must reach exactly one account",
		},
		{
			name: `the holder's answer ${what}`,
			holder: OLD,
			answers: { to: /^GET .*\/workers\/domains$/, status: 200, result },
			ends: nothing(OLD),
			says:
				what === "is full of another's"
					? "is on a Worker this file does not know"
					: "the answer is unreadable",
		},
		{
			name: `the zones' answer ${what}`,
			holder: OLD,
			answers: { to: /^GET \/zones$/, status: 200, result },
			ends: undone(before),
			says:
				what === "is full of another's"
					? "The zone's ID is unreadable"
					: "is not in this account",
		},
	]),
	{
		name: "the subdomain's answer is null",
		holder: OLD,
		answers: { to: /\/workers\/subdomain$/, status: 200, result: null },
		ends: nothing(OLD),
		says: "The domain step failed. (TypeError)",
	},
	{
		name: "the subdomain is somebody's name and a command",
		holder: OLD,
		subdomain: "x\n::set-env name=A::vrooplex",
		ends: nothing(OLD),
		says: "The account's workers.dev name is unreadable",
	},
	...[401, 403, 404, 422, 429, 500, 502].map(
		(code): Scenario => ({
			name: `GitHub answers ${code} in its own words`,
			holder: OLD,
			githubAnswers: {
				to: /./,
				status: code,
				...(code === 502 ? { html: true as const } : {}),
			},
			ends: nothing(OLD),
			says: `GitHub's list of successful runs: HTTP ${code}. GitHub's record is late`,
		}),
	),
	{
		name: "GitHub's record of an earlier run is somebody's words",
		holder: NEW,
		otherRuns: [[{ ...UNCONFIRMED, ends: PROSE, back: PROSE }]],
		ends: nothing(NEW),
		says: 'run 900, attempt 1 (step "First cutover failed - civicobservatory.com back to civic-observatory": another one) may still write the domain',
	},
	{
		name: "GitHub's names of an earlier run's steps are its own",
		holder: NEW,
		otherRuns: [[{ ...LOST, ago: 10, renamed: true }]],
		ends: nothing(NEW),
		says: 'run 900, attempt 1 (step "another step": its runner was lost) may still write the domain',
	},
	{
		name: "the apply is cancelled in the middle of a line",
		holder: OLD,
		cancelIn: "apply",
		ends: { ...undone(before), job: "cancelled" },
		says: ["[Database] create", "Nothing to give back"],
	},
	...(
		[
			[
				"the block is gone",
				{ block: "gone" },
				"Refusing: the block on /_serverFn is gone while Worker civic-observatory serves civicobservatory.com. Nothing was changed",
				"gone",
			],
			[
				"the zone answers nothing",
				{ block: "down" },
				"Refusing: the block on /_serverFn is unread while",
				"on",
			],
			[
				"the zone challenges where it blocked",
				{ block: "challenges the old path" },
				"Refusing: the block on /_serverFn is unread while",
				"on",
			],
			[
				"the zone challenges the runner",
				{ challenged: true },
				"Refusing: the block on /_serverFn is unread while",
				"on",
			],
			[
				"GitHub answers nothing",
				{ githubHiccups: 99 },
				"GitHub's list of successful runs: HTTP 503. GitHub's record is late",
				"on",
			],
			[
				"the deploy token reaches two accounts",
				{ twoAccounts: true },
				"must reach exactly one account",
				"on",
			],
			[
				"the deploy token is refused",
				{ refused: true },
				"Which account the token reaches: HTTP 403, error 10000: the token is not allowed this, or is not valid\nNothing was changed. If this is the production run",
				"on",
			],
			[
				"the domain is attached twice",
				{ heldTwice: true },
				"has two attachments",
				"on",
			],
			[
				"the account's workers.dev name is unreadable",
				{ subdomain: "elsewhere.example/x" },
				"The account's workers.dev name is unreadable",
				"on",
			],
		] as const
	).map(
		([name, with_, says, block]): Scenario => ({
			name,
			holder: OLD,
			...with_,
			ends: nothing(OLD, block),
			says,
		}),
	),
	{
		name: "the zone is another account's: the move is not asked",
		holder: OLD,
		zoneElsewhere: true,
		ends: undone(before),
		says: "Zone civicobservatory.com is not in this account",
	},
	{
		name: "another Worker holds the domain",
		holder: STRANGER,
		ends: nothing(STRANGER),
		says: "Refusing: civicobservatory.com is on a Worker this file does not know",
	},
	{
		name: "no Worker holds the domain",
		ends: nothing(undefined),
		says: "is on no Worker at all",
	},
	{
		name: "a later push, with sign-up open and another release of the data",
		holder: NEW,
		finishedRuns: 1,
		liveBreaks: at("/api/health", text('"signup":"closed"', '"signup":"open"')),
		ends: green(["apply managed"]),
		says: "cutover: finished; a later release leaves the domain, the data and the sign-up switch as they are",
	},
	{
		name: "a later push once the block is gone: it ends red and gives nothing back",
		holder: NEW,
		block: "gone",
		finishedRuns: 1,
		ends: {
			job: "failure",
			holder: NEW,
			block: "gone",
			events: ["apply managed"],
			gaveBack: false,
		},
		says: "THE ZONE'S BLOCK IS GONE",
	},
	{
		name: "a later push, and GitHub leaves two calls unanswered",
		holder: NEW,
		githubHiccups: 2,
		finishedRuns: 1,
		ends: green(["apply managed"]),
		says: "no answer, trying again: GitHub",
	},
	{
		name: "a later push whose check fails",
		holder: NEW,
		finishedRuns: 1,
		liveBreaks: broke,
		ends: { ...nothing(NEW), events: ["apply managed"] },
	},
	{
		name: "a later push whose data is too little: it ends red and gives nothing back",
		holder: NEW,
		finishedRuns: 1,
		liveBreaks: docket({ items: 12 }),
		ends: { ...nothing(NEW), events: ["apply managed"] },
		says: "has 12 items, fewer than 300",
	},
	...(
		[
			["is running again", [FINISHED, { ends: null, ago: 0 }]],
			["was run again and failed", [EARLY, FINISHED, UNCONFIRMED]],
		] as const
	).map(
		([what, attempts]): Scenario => ({
			name: `a later push whose check fails, while the run that finished the cutover ${what}: nothing goes back`,
			holder: NEW,
			otherRuns: [[EARLY], [...attempts]],
			liveBreaks: broke,
			ends: { ...nothing(NEW), events: ["apply managed"] },
			says: "cutover: finished; a later release leaves",
		}),
	),
	{
		name: "a later push after a hundred runs that did not finish, and one that did",
		holder: NEW,
		otherRuns: [
			...Array.from({ length: 120 }, () => [EARLY]),
			[FINISHED, EARLY],
		],
		liveBreaks: broke,
		ends: { ...nothing(NEW), events: ["apply managed"] },
		says: "cutover: finished",
	},
	{
		name: "a push after the domain was given back by hand",
		holder: OLD,
		finishedRuns: 1,
		ends: nothing(OLD),
		says: "no push or re-run moves it again",
	},
	{
		name: "the finished run is run again after the domain was given back by hand",
		holder: OLD,
		earlierAttempts: [FINISHED],
		ends: nothing(OLD),
		says: "no push or re-run moves it again",
	},
	{
		name: "the finished run is run again",
		holder: NEW,
		earlierAttempts: [FINISHED],
		ends: green(["apply managed"]),
	},
	{
		name: "a first cutover that failed and gave back is run again",
		holder: OLD,
		earlierAttempts: [GAVE_BACK, { ...EARLY, ends: "cancelled" }],
		ends: green(ALL),
	},
];
