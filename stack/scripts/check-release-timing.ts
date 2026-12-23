import { check, root, start } from "./check-release-harness";

const SILENT_MS = 600;
const BUSY_MS = 300;

async function timeOnce(busy: string) {
	const { code, settled, exited } = await start(
		process.execPath,
		[
			"-e",
			`console.log("not settled yet: x"); process.stdin.once("data", () => { console.error("is not right"); setTimeout(() => process.exit(1), ${SILENT_MS}); });`,
		],
		{ PATH: process.env.PATH, HOME: process.env.HOME },
		root,
		true,
	).done;
	check(
		code === 1 && exited - settled >= SILENT_MS,
		`a child that gives up and stays alive in silence is timed to its exit, not to its last word${busy}`,
		`exit ${code}, ${exited - settled} ms from the marker to the exit`,
	);
}

export async function startTiming() {
	await timeOnce("");
	const pending = timeOnce(
		`, even while check:release is busy for ${BUSY_MS} ms`,
	);
	const end = performance.now() + BUSY_MS;
	let now = performance.now();
	while (now < end) now = performance.now();
	await pending;
}
