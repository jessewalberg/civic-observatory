import { facts, type ReleaseBreak, release } from "./check-breaks-kinds";

export const withSettleBreaks = (breaks: ReleaseBreak[]): ReleaseBreak[] => [
	...breaks,
	release(
		"a settle loop that sleeps past its deadline passes",
		"gives up at its deadline",
		"scripts/check-production-helpers.ts",
		"opts.local ? 20_000 : remoteMs, deadline - Date.now()",
		"opts.local ? 20_000 : remoteMs, Number.POSITIVE_INFINITY",
	),
	facts(
		"a child that stays alive in silence is timed to its last word",
		/check:release failed: a child that gives up and stays alive in silence is timed to its exit/,
		"scripts/check-release-harness.ts",
		'child.on("exit", () => {',
		'for (const stream of [child.stdout, child.stderr]) stream.on("data", () => {',
	),
];
