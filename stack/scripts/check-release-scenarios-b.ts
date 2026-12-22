import { at, NEW, OLD, PROSE, status, text } from "./check-release-harness";
import { CALL } from "./check-release-production";
import {
	EARLY,
	FINISHED,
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
	there,
	undone,
} from "./check-release-scenarios-a";

export const SCENARIOS_B: Scenario[] = [
	...(
		[
			[
				"GitHub counts two runs and lists one, and the other finished the cutover",
				{ otherRuns: [[FINISHED]], list: "cut short" },
				"counts 2 and lists 1",
			],
			[
				"GitHub counts 122 runs and lists a hundred, and one of the others finished the cutover",
				{
					otherRuns: [
						[LOST],
						...Array.from({ length: 119 }, () => [EARLY]),
						[FINISHED],
					],
					list: "without its second page",
				},
				"counts 122 and lists 100",
			],
			[
				"GitHub’s list is empty, and a run finished the cutover",
				{ otherRuns: [[FINISHED]], list: "empty" },
				"Refusing: GitHub does not list this run.",
			],
			[
				"GitHub lists this run alone, not the first one, that finished the cutover",
				{ otherRuns: [[FINISHED]], unlisted: [0] },
				"begins at run 2, not at run 1",
			],
			[
				"GitHub’s list has lost its beginning, where a run finished the cutover, and has one that moved the domain",
				{ otherRuns: [[LOST], [FINISHED]], unlisted: [1] },
				"begins at run 2, not at run 1",
			],
			[
				"GitHub counts a successful run and lists none",
				{ finishedRuns: 1, successes: "unlisted" },
				"GitHub's list of successful runs counts 1 and lists 0",
			],
			[
				"GitHub lists a successful run without its number",
				{ finishedRuns: 1, successes: "unnumbered" },
				"GitHub's list of successful runs counts 1 and lists 1",
			],
			[
				"this run is the first, and somebody moved the domain",
				{},
				"that finished the cutover and none that moved the domain",
			],
			[
				"GitHub lists a run that moved the domain, not yet the later one that finished",
				{ otherRuns: [[FINISHED], [LOST]], unlisted: [0] },
				"Refusing: GitHub's list of production.yml's runs has run 3 and not the one before it.",
			],
			[
				"no run moved the domain: somebody did",
				{ otherRuns: [[EARLY], [EARLY]] },
				"and none that moved the domain. Nothing was changed. Read the runs",
			],
			[
				"an earlier run lost its runner before its move",
				{ otherRuns: [[{ ...LOST, lostIn: "The pages" }]] },
				"and none that moved the domain",
			],
			[
				"an earlier run was cancelled before its move began",
				{
					otherRuns: [
						[
							{
								ends: "cancelled",
								move: "cancelled",
								neverBegan: true,
								ago: 90,
							},
						],
					],
				},
				"and none that moved the domain",
			],
			[
				"an earlier run has not ended, as far as GitHub shows",
				{ otherRuns: [[{ ends: null, ago: 1 }], [LOST]] },
				"GitHub does not say how run 900, attempt 1 ended (in_progress)",
			],
			[
				"GitHub’s list of an earlier run’s jobs is cut short",
				{ otherRuns: [[LOST]], jobsList: "cut short" },
				"GitHub's list of the jobs of run 900, attempt 1 counts 2 and lists 1",
			],
			[
				"GitHub’s list of an earlier run’s jobs is unreadable",
				{ otherRuns: [[LOST]], jobsList: "unreadable" },
				"GitHub's list of the jobs of run 900, attempt 1: it is unreadable",
			],
			[
				"GitHub says in its own words how an earlier run is",
				{ otherRuns: [[{ ends: null, status: PROSE, ago: 1 }], [LOST]] },
				"GitHub does not say how run 900, attempt 1 ended (nothing known)",
			],
		] as const
	).map(
		([what, with_, says]): Scenario => ({
			name: `${what}: the run refuses before it changes anything`,
			holder: NEW,
			failedApply: 1,
			...with_,
			ends: nothing(NEW),
			says,
		}),
	),
	{
		name: "GitHub lists a run as it first ended, and it was run again and finished: a push that fails gives nothing back",
		holder: NEW,
		otherRuns: [[LOST, FINISHED]],
		list: "lags",
		failedApply: 1,
		ends: { ...nothing(NEW), events: ["apply managed"] },
		says: "cutover: finished",
	},
	{
		name: "a run that waits behind this one stops nothing",
		holder: NEW,
		otherRuns: [[{ ends: null, status: "pending", ago: 0 }], [LOST]],
		ends: green(["apply managed"]),
	},
	...(
		[
			[
				"GitHub’s list is empty",
				{ otherRuns: [[FINISHED]], list: "empty" },
				"Refusing: GitHub does not list this run.",
			],
			[
				"GitHub’s list is cut short",
				{ otherRuns: [[FINISHED]], list: "cut short" },
				"counts 2 and lists 1",
			],
			[
				"GitHub does not list the finished run yet",
				{ otherRuns: [[EARLY], [FINISHED], [EARLY]], unlisted: [1] },
				"Refusing: GitHub's list of production.yml's runs has run 3 and not the one before it.",
			],
			[
				"GitHub’s list has lost its beginning, where a run finished the cutover",
				{ otherRuns: [[EARLY], [FINISHED]], unlisted: [1] },
				"begins at run 2, not at run 1",
			],
			[
				"GitHub lists this run alone, not the first one, that finished the cutover",
				{ otherRuns: [[FINISHED]], unlisted: [0] },
				"begins at run 2, not at run 1",
			],
			[
				"GitHub counts a successful run and lists none",
				{ finishedRuns: 1, successes: "unlisted" },
				"GitHub's list of successful runs counts 1 and lists 0",
			],
			[
				"GitHub lists a successful run without its number",
				{ finishedRuns: 1, successes: "unnumbered" },
				"GitHub's list of successful runs counts 1 and lists 1",
			],
			[
				"the successful run GitHub lists is one before the first that counts",
				{ finishedRuns: 1, successes: "before the first" },
				"begins at run 2, not at run 1",
			],
		] as const
	).map(
		([what, with_, says]): Scenario => ({
			name: `a push after the domain was given back by hand, and ${what}: nothing is moved`,
			holder: OLD,
			...with_,
			ends: nothing(OLD),
			says,
		}),
	),
	{
		name: "a run that fails before its move while somebody moves the domain by hand: it gives back nothing it has not moved",
		holder: OLD,
		devBreaks: broke,
		byHand: { before: " restore", holder: NEW },
		ends: {
			job: "failure",
			holder: NEW,
			block: "on",
			events: before,
			gaveBack: true,
		},
		says: "Nothing to give back: this run has not moved civicobservatory.com",
	},
	...(
		[
			[
				"the first cutover is due",
				OLD,
				{},
				"cutover: the first one; this run waits for the load and moves the domain",
			],
			[
				"a run did not finish it",
				NEW,
				{ otherRuns: [[LOST]] },
				"cutover: the first one did not finish; a run carries it on, and gives the domain back if it fails (moved by run 900, attempt 1)",
			],
			[
				"nothing says whose the move was",
				NEW,
				{ otherRuns: [[EARLY]] },
				"cutover: unknown; GitHub shows no run that finished it and none that moved the domain, so no run goes on",
			],
			[
				"a domain write was not confirmed",
				NEW,
				{ otherRuns: [[UNCONFIRMED]] },
				"may still write the domain: no run goes on before 20",
			],
			[
				"it is finished",
				NEW,
				{ finishedRuns: 1 },
				"cutover: finished; a later release leaves the domain, the data and the sign-up switch as they are",
			],
			[
				"it was given back since",
				OLD,
				{ otherRuns: [[FINISHED]] },
				"cutover: finished, and the domain was given back by hand since",
			],
		] as const
	).map(
		([what, holder, with_, says]): Scenario => ({
			name: `the read by hand, where ${what}`,
			byHandRead: true,
			holder,
			...with_,
			ends: {
				job: "success",
				holder,
				block: "on",
				events: [],
				gaveBack: false,
			},
			says,
		}),
	),
	{
		name: "a first cutover whose runner died after the move is run again: it is carried on, and is finished",
		holder: NEW,
		earlierAttempts: [LOST],
		ends: green(["apply managed"]),
		says: "cutover: the first one did not finish; a run carries it on",
	},
	{
		name: "a first cutover whose runner died after the move is run again, and its live check fails: the domain goes back",
		holder: NEW,
		earlierAttempts: [{ ...LOST, ends: "cancelled" }],
		liveBreaks: broke,
		ends: undone(["apply managed", ...back]),
		says: "/ answered 500",
	},
	{
		name: "a later push after a first cutover whose runner died: it is carried on, and is finished",
		holder: NEW,
		otherRuns: [[LOST]],
		ends: green(["apply managed"]),
		says: "a run carries it on",
	},
	{
		name: "a later push after a first cutover whose runner died, and its live check fails: the domain goes back",
		holder: NEW,
		otherRuns: [
			[LOST, { ...EARLY, ends: "cancelled", back: "skipped" }],
			[EARLY],
		],
		liveBreaks: at(CALL, status(500)),
		ends: undone(["apply managed", ...back]),
		says: "that says nothing answered 500",
	},
	{
		name: "an unfinished cutover whose apply fails: the domain goes back",
		holder: NEW,
		earlierAttempts: [LOST],
		failedApply: 1,
		ends: undone(["apply managed", ...back]),
	},
	{
		name: "an unfinished cutover that is cancelled after its apply: the domain goes back",
		holder: NEW,
		earlierAttempts: [LOST],
		cancelAfter: "Deploy production",
		ends: { ...undone(["apply managed", ...back]), job: "cancelled" },
	},
	{
		name: "an unfinished cutover with sign-up already open: it is carried on",
		holder: NEW,
		earlierAttempts: [LOST],
		liveBreaks: at("/api/health", text('"signup":"closed"', '"signup":"open"')),
		ends: green(["apply managed"]),
	},
	{
		name: "an unfinished cutover while the block is gone: the run ends red, and the domain stays on the new Worker",
		holder: NEW,
		earlierAttempts: [LOST],
		block: "gone",
		ends: {
			job: "failure",
			holder: NEW,
			block: "gone",
			events: ["apply managed"],
			gaveBack: true,
		},
		says: [
			"the block on /_serverFn: gone",
			"THE ZONE'S BLOCK IS GONE",
			"Not given back",
		],
	},
	{
		name: "a first cutover whose runner died and that was given back by hand is run again: it starts over",
		holder: OLD,
		earlierAttempts: [LOST],
		ends: green(ALL),
		says: "cutover: the first one; this run waits",
	},
	{
		name: "cancelled after the move",
		holder: OLD,
		cancelAfter: "move civicobservatory.com",
		ends: { ...undone([...before, ...there, ...back]), job: "cancelled" },
		says: "the block on /_serverFn: on",
	},
	{
		name: "cancelled after the second apply",
		holder: OLD,
		cancelAfter: "Deploy production",
		ends: { ...undone([...ALL, ...back]), job: "cancelled" },
	},
	{
		name: "cancelled inside the move, and the listing still names the old Worker",
		holder: OLD,
		cancelIn: "move",
		listingLag: 40,
		ends: { ...undone([...before, ...there, ...back]), job: "cancelled" },
	},
	{
		name: "cancelled inside the move while the zone answers nothing: the domain goes back",
		holder: OLD,
		cancelIn: "move",
		downAtGiveBack: true,
		ends: { ...undone([...before, ...there, ...back]), job: "cancelled" },
		says: "the block on /_serverFn: unread",
	},
];
