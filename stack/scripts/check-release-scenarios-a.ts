import {
	at,
	type Breaks,
	header,
	NEW,
	OLD,
	status,
	text,
} from "./check-release-harness";
import {
	EARLY,
	GAVE_BACK,
	type Scenario,
	UNCONFIRMED,
} from "./check-release-rehearse";

export const before = ["apply unmanaged"];
export const there = ["domain to new"];
export const back = ["domain to old"];
export const broke: Breaks = at("/", status(500));
export const undone = (events: string[]) => ({
	job: "failure" as const,
	holder: OLD,
	block: "on" as const,
	events,
	gaveBack: true,
});
export const nothing = (
	holder: string | undefined,
	block: "on" | "gone" = "on",
) => ({
	job: "failure" as const,
	holder,
	block,
	events: [],
	gaveBack: false,
});
export const green = (events: string[]) => ({
	job: "success" as const,
	holder: NEW,
	block: "on" as const,
	events,
	gaveBack: false,
});
export const ALL = [...before, ...there, "apply managed"];

export const SCENARIOS_A: Scenario[] = [
	{
		name: "first cutover",
		holder: OLD,
		ends: green(ALL),
		says: [
			"cutover: the first one; this run waits for the load and moves the domain",
			"not yet: no release is loaded",
			"Loaded: release 1, ",
			"left: civicobservatory.com -> Worker civic-docket-production",
			"WORKERS_SUBDOMAIN: ***",
			"the block on /_serverFn: on",
			"\nDeploy · production\nLoading stack state\nPlan ready (1.2s)\nPlan: 3 to create, 13 binding changes\n[Database] create\n[Website/SIGNUP_CLIENT_KEY] create\n[Website/Access] noop\n[Website] creating\nDone: 3 succeeded (24.0s)\nAlchemy: ",
			" lines are not shown here; it ended with 0.",
		],
	},
	{
		name: "the load comes late, and no edge has the Worker at first",
		holder: OLD,
		loadAfter: 15,
		ends: green(ALL),
		says: ["not yet: HTTP 404, not the docket", "Loaded: release 1"],
	},
	{
		name: "the load never comes",
		holder: OLD,
		loadAfter: "never",
		ends: undone(before),
		says: [
			"The load never came (last: no release is loaded)",
			"Nothing to give back",
		],
	},
	{
		name: "the load has 299 items",
		holder: OLD,
		loadAfter: "too few",
		ends: undone(before),
		says: [
			"not yet: release 1 has 299 items, fewer than 300",
			"The load never came",
		],
	},
	{
		name: "the load is half stated",
		holder: OLD,
		loadAfter: "half stated",
		ends: undone(before),
		says: "The load never came (last: no release is loaded)",
	},
	{
		name: "another commit's report names the data",
		holder: OLD,
		loadAfter: "another's report",
		ends: undone(before),
		says: ["not yet: another commit's report", "The load never came"],
	},
	{
		name: "another commit names the data",
		holder: OLD,
		loadAfter: "of another commit",
		ends: undone(before),
		says: ["not yet: HTTP 200, another commit", "The load never came"],
	},
	{
		name: "another release of the data is loaded between the wait and the check",
		holder: OLD,
		loadedAgain: "before the move",
		ends: undone(before),
		says: "not the one the wait saw (release 1,",
	},
	{
		name: "another release of the data is loaded after the move: the domain goes back",
		holder: OLD,
		loadedAgain: "after the move",
		ends: undone([...ALL, ...back]),
		says: "not the one the wait saw (release 1,",
	},
	{
		name: "the load is there from an earlier run",
		holder: OLD,
		loadAfter: 1,
		earlierAttempts: [EARLY],
		ends: green(ALL),
		says: "Loaded: release 1",
	},
	{
		name: "cancelled in the wait",
		holder: OLD,
		cancelIn: "wait",
		ends: { ...undone(before), job: "cancelled" },
		says: "Nothing to give back",
	},
	{
		name: "the live check fails",
		holder: OLD,
		liveBreaks: broke,
		ends: undone([...ALL, ...back]),
		says: "/ answered 500",
	},
	{
		name: "the live site serves another commit",
		holder: OLD,
		liveBreaks: at("/api/health", header("x-commit-sha", "3".repeat(40))),
		ends: undone([...ALL, ...back]),
		says: "never answered",
	},
	{
		name: "the zone adds its script to the live pages",
		holder: OLD,
		liveBreaks: at(
			"/",
			text(
				"</body>",
				'<script src="https://static.cloudflareinsights.com/beacon.min.js"></script></body>',
			),
		),
		ends: undone([...ALL, ...back]),
		says: "something of Cloudflare's is in it",
	},
	{
		name: "the second apply fails",
		holder: OLD,
		failedApply: 2,
		ends: undone([...ALL, ...back]),
	},
	{
		name: "the move takes effect but the listing lags past a minute",
		holder: OLD,
		listingLag: 40,
		ends: undone([...before, ...there, ...back]),
		says: "did not move to Worker",
	},
	{
		name: "Cloudflare refuses the move",
		holder: OLD,
		moveRefused: true,
		ends: undone([...before, ...back]),
		says: "Moving the domain: HTTP 409, error 100116: it conflicts with what is there",
	},
	{
		name: "the live check fails, and Cloudflare leaves two give-back calls unanswered",
		holder: OLD,
		liveBreaks: broke,
		hiccups: 2,
		ends: undone([...ALL, ...back]),
		says: [
			"no answer, trying again: Which account the token reaches: HTTP 503, error 10001: Cloudflare did not answer it",
			"[success] First cutover failed",
		],
	},
	{
		name: "the live check fails and the zone answers nothing: no run changed the block, so the domain goes back",
		holder: OLD,
		liveBreaks: broke,
		downAtGiveBack: true,
		ends: undone([...ALL, ...back]),
		says: "the block on /_serverFn: unread",
	},
	{
		name: "the block is gone after the move: the run ends red and changes nothing of its own, and the domain stays on the new Worker",
		holder: OLD,
		byHand: { before: ' "$CHECK_MODE"', blockGone: true },
		ends: {
			job: "failure",
			holder: NEW,
			block: "gone",
			events: ALL,
			gaveBack: true,
		},
		says: [
			"THE ZONE'S BLOCK IS GONE",
			"Not given back: the block on /_serverFn is gone",
			"stays on Worker civic-docket-production",
			"left: civicobservatory.com -> Worker civic-docket-production",
		],
	},
	{
		name: "the live check fails after somebody took the block away: the domain stays on the new Worker",
		holder: OLD,
		liveBreaks: broke,
		byHand: { before: " restore", blockGone: true },
		ends: {
			job: "failure",
			holder: NEW,
			block: "gone",
			events: ALL,
			gaveBack: true,
		},
		says: "Not given back: the block on /_serverFn is gone",
	},
	{
		name: "the domain is taken back by hand before the live check: it is named again",
		holder: OLD,
		byHand: { before: ' "$CHECK_MODE"', holder: OLD },
		ends: undone([...ALL, ...back]),
		says: "not the docket",
	},
	{
		name: "the domain is detached by hand before the live check: the old Worker is attached again",
		holder: OLD,
		byHand: { before: ' "$CHECK_MODE"', detaches: true },
		ends: undone([...ALL, "domain attached to old"]),
		says: "civicobservatory.com -> no Worker",
	},
	{
		name: "the move is not answered, the domain is given back, and then the move takes effect: the next run carries the cutover on",
		holder: OLD,
		lateCalls: "move",
		ends: {
			job: "failure",
			holder: NEW,
			block: "on",
			events: [...before, ...back, "domain to new, late"],
			gaveBack: true,
		},
		says: [
			"no answer, trying again: Moving the domain: HTTP 503",
			"[failure] First cutover - move",
			"left: civicobservatory.com -> Worker civic-observatory",
		],
	},
	{
		name: "the give-back is not answered and takes effect later: the old Worker serves behind its block",
		holder: OLD,
		liveBreaks: broke,
		lateCalls: "give-back",
		ends: {
			job: "failure",
			holder: OLD,
			block: "on",
			events: [...ALL, "domain to old, late"],
			gaveBack: true,
		},
		says: [
			"no answer, trying again: Giving the domain back: HTTP 503",
			"[failure] First cutover failed",
			"left: civicobservatory.com -> Worker civic-docket-production",
		],
	},
	{
		name: "the first call of a give-back is not answered and lands after the second was: the domain is back, and the step ends red",
		holder: OLD,
		liveBreaks: broke,
		lateCalls: "first give-back",
		ends: undone([...ALL, ...back, "domain to old, late"]),
		says: [
			"[failure] First cutover failed",
			"left a call that moves it unanswered",
		],
	},
	{
		name: "the first call of a move is not answered and lands after the domain was given back: the give-back ends red",
		holder: OLD,
		liveBreaks: broke,
		lateCalls: "first move",
		ends: {
			job: "failure",
			holder: NEW,
			block: "on",
			events: [...ALL, ...back, "domain to new, late"],
			gaveBack: true,
		},
		says: [
			"[success] First cutover - move",
			"[failure] First cutover failed",
			"left a call that moves it unanswered",
		],
	},
	{
		name: "the first call of a move is not answered and lands after the cutover was finished: nothing changes",
		holder: OLD,
		lateCalls: "first move",
		ends: green([...ALL, "domain to new, late"]),
	},
	{
		name: "the last run’s give-back was not answered five minutes ago: the next run refuses before it changes anything, and then it lands",
		holder: NEW,
		otherRuns: [[UNCONFIRMED]],
		pending: OLD,
		ends: { ...nothing(OLD), events: ["domain to old, late"] },
		says: [
			'Refusing: run 900, attempt 1 (step "First cutover failed - civicobservatory.com back to civic-observatory": failure) may still write the domain, after its end. Nothing was changed.',
			"A run may go on after 20",
		],
	},
	{
		name: "an hour after a give-back that was not answered and did not land: the next run carries the cutover on, and finishes it",
		holder: NEW,
		otherRuns: [[{ ...UNCONFIRMED, ago: 61 }]],
		ends: green(["apply managed"]),
		says: "a run carries it on, and gives the domain back if it fails (moved by run 900, attempt 1)",
	},
	{
		name: "an hour after a give-back that was not answered and did land: the next run starts over",
		holder: OLD,
		otherRuns: [[{ ...UNCONFIRMED, ago: 61 }]],
		ends: green(ALL),
		says: "cutover: the first one; this run waits",
	},
	...(
		[
			["the give-back failed", { back: "failure" }, NEW],
			["the give-back was cancelled", { back: "cancelled" }, NEW],
			[
				"the runner died in the give-back",
				{ lostIn: "First cutover failed" },
				NEW,
			],
			["the move failed, and it was given back", { move: "failure" }, OLD],
			[
				"the move was cancelled, and it was given back",
				{ move: "cancelled" },
				OLD,
			],
			["the runner died in the move", { lostIn: "First cutover - move" }, NEW],
			["the runner died after the move", { lostIn: "Check https" }, NEW],
			["the runner died in the wait", { lostIn: "First cutover - wait" }, OLD],
			[
				"the runner died before the move, where GitHub’s record of it ends",
				{ lostIn: "The pages", stops: "where it was lost" },
				OLD,
			],
			[
				"the give-back failed, and GitHub has no end of its job",
				{ back: "failure", noEnd: true },
				NEW,
			],
		] as const
	).flatMap(([what, past, holder]): Scenario[] =>
		[59, 61].map((ago) => ({
			name: `${ago} minutes ago ${what}: a run ${ago < 60 ? "refuses" : "goes on"}`,
			holder,
			earlierAttempts: [{ ...GAVE_BACK, ...past, ago }],
			ends:
				ago < 60
					? nothing(holder)
					: green(holder === NEW ? ["apply managed"] : ALL),
			says:
				ago < 60
					? 'Refusing: run 1001, attempt 1 (step "'
					: `cutover: the first one${holder === NEW ? " did not finish" : ""};`,
		})),
	),
	{
		name: "two attempts left a write unconfirmed, the later one 30 minutes ago: the run refuses until an hour after that one",
		holder: NEW,
		earlierAttempts: [
			{ ...UNCONFIRMED, ago: 61 },
			{ ...UNCONFIRMED, move: "skipped", ago: 30 },
		],
		ends: nothing(NEW),
		says: 'Refusing: run 1001, attempt 2 (step "First cutover failed',
	},
	{
		name: "an attempt that refused inside the hour makes it no longer",
		holder: NEW,
		earlierAttempts: [
			{ ...UNCONFIRMED, ago: 61 },
			{ ends: "failure", move: "skipped", back: "skipped", ago: 30 },
		],
		ends: green(["apply managed"]),
		says: "moved by run 1001, attempt 1",
	},
	...(
		[
			[
				"failed in its setup",
				{ ends: "failure", stops: "in its setup", ago: 2 },
			],
			[
				"was cancelled in the queue",
				{ ends: "cancelled", stops: "in the queue", ago: 2 },
			],
			[
				"lost its runner after its give-back",
				{ ...GAVE_BACK, lostIn: "Complete job" },
			],
		] as const
	).map(
		([what, past]): Scenario => ({
			name: `an attempt that ${what} two minutes ago has nothing that may land: a run goes on`,
			holder: OLD,
			earlierAttempts: [past],
			ends: green(ALL),
		}),
	),
];
