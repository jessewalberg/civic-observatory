import { readFileSync } from "node:fs";
import type { LoadChecks } from "./check-load-cases";
import {
	ACCOUNT,
	changed,
	content,
	DATABASE,
	type LoadHarness,
	sleep,
} from "./check-load-cloud";
import { CURRENT, loadStatements, readBundle } from "./docket-bundle";
import { type BundleFile, root } from "./harness";
import { openRemote } from "./local-d1";

export async function sessionEnds(
	h: LoadHarness,
	{ must }: LoadChecks,
	bundle: BundleFile,
	env: Record<string, string> = {},
) {
	h.state.requests = [];
	h.state.uploaded = "";
	const { ok, said } = await h.load(bundle, undefined, {
		D1_PROXY: "",
		...env,
	});
	const metadata =
		/name="metadata"[\s\S]*?\r\n\r\n([\s\S]*?)\r\n--/.exec(
			h.state.uploaded,
		)?.[1] ?? "{}";
	const { bindings } = JSON.parse(metadata) as {
		bindings?: { name: string; text?: string }[];
	};
	const ends = bindings?.find(({ name }) => name === "UNTIL")?.text ?? "";
	must(
		/^\d{13}$/.test(ends) &&
			Number(ends) > Date.now() + 480_000 &&
			Number(ends) <= Date.now() + 600_000 &&
			h.state.uploaded.includes("The session is over."),
		`the edge preview ends by itself within ten minutes: ${ends}`,
	);
	return { ok, said, bindings, ends };
}

export async function wrongClock(
	h: LoadHarness,
	checks: LoadChecks,
	bundle: BundleFile,
) {
	const { expect, must } = checks;
	let year = 2100;
	for (const skew of [-300, 300, -3_600, 86_400]) {
		const env = { REHEARSAL_SKEW: String(skew) };
		const args = ["--stage", "preview"];
		const told = (said: string) => {
			const [, database = "", machine = ""] =
				/may still be made until (\S+Z) by the database's clock, (\S+Z) by this machine's, and not after\./.exec(
					said,
				) ?? [];
			const off = (text: string, by: number) =>
				Math.abs(Date.parse(text) - Date.now() - 600_000 - by * 1_000);
			return off(database, 0) < 60_000 && off(machine, skew) < 60_000;
		};
		const before = await h.dump();
		for (const aged of [620, -620]) {
			await h.control({ aged });
			const late = await h.load(changed(bundle, year), args, env);
			must(
				!late.ok &&
					/CHECK constraint failed/.test(late.said) &&
					told(late.said) &&
					(await h.dump()) === before,
				`${skew} s wrong, a load ${aged} s late: ${late.said}`,
			);
		}
		await h.control({ aged: 590 });
		const inTime = await h.load(changed(bundle, year), args, env);
		await h.control();
		must(inTime.ok, `${skew} s wrong, a load 590 s late: ${inTime.said}`);
		const stored = (
			await h.sql("SELECT loaded_at FROM releases ORDER BY seq DESC LIMIT 1")
		)[0]?.loaded_at;
		must(
			Math.abs(Date.parse(String(stored)) + 590_000 - Date.now()) < 60_000,
			`${skew} s wrong: the release is stored as loaded at ${stored}`,
		);
		must(
			(await h.run("signup-switch", ["open", ...args], env)).ok,
			`${skew} s wrong: the switch opens`,
		);
		await h.control({ aged: 620 });
		const late = await h.run("signup-switch", ["closed", ...args], env);
		await h.control({ aged: 590 });
		const closed = await h.run("signup-switch", ["closed", ...args], env);
		await h.control();
		must(
			late.said.includes("reads back as open, not closed") && closed.ok,
			`${skew} s wrong, the switch: ${late.said} ${closed.said}`,
		);
		await h.sql(
			"CREATE TRIGGER broken BEFORE UPDATE ON settings BEGIN SELECT RAISE(ABORT, 'broken'); END",
		);
		const unsure = await h.run("signup-switch", ["open", ...args], env);
		await h.sql("DROP TRIGGER broken");
		must(
			!unsure.ok && told(unsure.said),
			`${skew} s wrong, a switch that fails: ${unsure.said}`,
		);
		await sessionEnds(h, checks, bundle, env);
		year += 1;
	}
	must((await h.load(bundle)).ok, "and the old content again");
	expect(
		true,
		"a machine whose clock is 5 minutes, an hour or a day wrong, fast or slow: what arrives after 590 s is made, after 620 s not, the session's deadline and the stored time are right, and what is said names both clocks",
	);
	await h.control();
}

async function interruptedDeadlines(
	h: LoadHarness,
	{ expect, must }: LoadChecks,
	bundle: BundleFile,
) {
	const old = await h.dump();
	await h.control({ spoil: true });
	const spoiled = await h.load(changed(bundle, 2031));
	expect(
		!spoiled.ok &&
			/The load failed, whole: D1: /.test(spoiled.said) &&
			/Release \d+ is there\. If the database never answered, the load may still be made until \S+Z by the database's clock, \S+Z by this machine's, and not after\. Run the same command again/.test(
				spoiled.said,
			) &&
			(await h.dump()) === old,
		"a batch that fails half way leaves the old release whole, says which one is there, and until when a load may still land",
	);
	await h.control({ aged: 590 });
	const inTime = await h.load(changed(bundle, 2030));
	must(inTime.ok, `a load held back for 590 s is made: ${inTime.said}`);
	must((await h.load(bundle)).ok, "and the old content again");
	const whole_ = await h.dump();
	for (const aged of [620, 86_400, -620]) {
		await h.control({ aged });
		const late = await h.load(changed(bundle, 2031));
		must(
			!late.ok &&
				/CHECK constraint failed: item_count > 0/.test(late.said) &&
				(await h.dump()) === whole_,
			`a load that arrives ${aged} s late: ${late.said}`,
		);
	}
	await h.control();
	const opened = await h.run("signup-switch", ["open", "--stage", "preview"]);
	must(opened.ok, opened.said);
	await h.control({ aged: 620 });
	const tooLate = await h.run("signup-switch", [
		"closed",
		"--stage",
		"preview",
	]);
	await h.control();
	must(
		!tooLate.ok && tooLate.said.includes("reads back as open, not closed"),
		`a switch that arrives late: ${tooLate.said}`,
	);
	await h.run("signup-switch", ["closed", "--stage", "preview"]);
	await h.control({ until: String(Date.now() - 1) });
	const over = await h.load(changed(bundle, 2031));
	const overSwitch = await h.run("signup-switch", [
		"open",
		"--stage",
		"preview",
	]);
	must(
		!over.ok && !overSwitch.ok && (await h.dump()) === whole_,
		`after the session's deadline: ${over.said} ${overSwitch.said}`,
	);
	for (const until of ["", "soon"]) {
		await h.control({ until });
		must(!(await h.load(changed(bundle, 2031))).ok, `a deadline of "${until}"`);
	}
	await h.control();
	expect(
		(await h.dump()) === whole_,
		"a load that arrives later than ten minutes after it was asked for, or through a session past its deadline, changes nothing",
	);
}

async function interruptedConcurrencyAndKills(
	h: LoadHarness,
	{ expect, must }: LoadChecks,
	bundle: BundleFile,
) {
	await h.control({ drop: true });
	const lost = await h.load(changed(bundle, 2032));
	await h.control();
	expect(
		lost.ok &&
			/Release \d+: .*the answer was lost, and the release is there/.test(
				lost.said,
			),
		"a load whose answer is lost is read back, and said to be there",
	);
	const base = await h.dump();
	await h.control({ gather: 2 });
	const both = await Promise.all([
		h.load(changed(bundle, 2033)),
		h.load(changed(bundle, 2034)),
	]);
	await h.control();
	const winner = both.find(({ ok }) => ok);
	const loser = both.find(({ ok }) => !ok);
	const [{ n: now_ } = { n: 0 }] = await h.sql(
		"SELECT max(seq) AS n FROM releases",
	);
	expect(
		winner?.said.includes(`Release ${now_}: `) === true &&
			/UNIQUE constraint failed: releases\.seq/.test(loser?.said ?? "") &&
			loser?.said.includes(`Release ${now_} is there`) === true &&
			(await h.sql("SELECT count(*) AS n FROM releases"))[0]?.n === now_ &&
			(await h.dump()) !== base,
		"of two loads from the same release one finishes and the other fails whole, and says so",
	);
	let kept = 0;
	let finished = 0;
	for (const [at, delay] of [0, 0, 5, 10, 20, 30, 45, 60, 90, 140].entries()) {
		const before = await h.dump();
		const next = changed(bundle, 2040 + at);
		const going = h.start(
			"load-docket",
			[h.fileOf(next), "--stage", "preview"],
			{},
		);
		for (let i = 0; !going.said().includes("Loading"); i++) {
			must(i < 3_000, `the load began: ${going.said()}`);
			await sleep(10);
		}
		await sleep(delay);
		going.kill();
		await going.ended;
		await sleep(250);
		const after = await h.dump();
		if (after === before) kept += 1;
		else {
			finished += 1;
			must(
				content(after).split(`(${2040 + at})`).length - 1 >=
					bundle.items.length &&
					(await h.sql("SELECT count(*) AS n FROM items"))[0]?.n ===
						bundle.items.length,
				`a load killed after ${delay} ms left something else`,
			);
		}
		const again = await h.load(next);
		must(
			again.ok && /Release \d+( is this file already|: )/.test(again.said),
			`the same command after the kill: ${again.said}`,
		);
	}
	expect(
		kept + finished === 10,
		`of 10 loads whose client was killed, ${kept} left the old release whole and ${finished} the new one, none anything else; the same command again finishes each`,
	);
}

export async function interrupted(
	h: LoadHarness,
	checks: LoadChecks,
	bundle: BundleFile,
) {
	await interruptedDeadlines(h, checks, bundle);
	await interruptedConcurrencyAndKills(h, checks, bundle);
	const database = await openRemote(DATABASE, h.cloudOrigin);
	const whole = await h.dump();
	const current = (await database.batch([CURRENT]))[0]?.rows[0];
	const good = loadStatements(
		readBundle(changed(bundle, 2060)),
		{ seq: Number(current?.seq), digest: "", items: bundle.items.length },
		undefined,
		new Date().toISOString(),
	);
	for (const place of [0, 1, 4, Math.floor(good.length / 2), good.length]) {
		const bad = [...good];
		bad.splice(place, 0, ["INSERT INTO items (id) VALUES (NULL)", []]);
		checks.must(
			(await database.batch(bad).catch(() => "failed")) === "failed" &&
				(await h.dump()) === whole,
			`a wrong statement at ${place} rolls the batch back`,
		);
	}
	await database.close();
	checks.expect(
		true,
		"a wrong statement in any of 5 places rolls the whole batch back",
	);
	await h.control();
}

export async function switchAndReport(
	h: LoadHarness,
	{ expect, must }: LoadChecks,
) {
	await h.sql(
		`INSERT INTO signups (email, role, towns, token_hash, created_at) VALUES ('seen-by-nobody@example.com', 'resident', '["aldermoor"]', '${"7".repeat(64)}', 1)`,
	);
	const args = ["--stage", "preview"];
	const opened = await h.run("signup-switch", ["open", ...args]);
	const asked = await h.control();
	must(
		opened.said === "Stage: preview\nSign-up is open." &&
			(await h.sql("SELECT signup_open AS n FROM settings"))[0]?.n === 1 &&
			asked.length === 4 &&
			asked.every(({ statements }) => statements === 1),
		`opened: ${opened.said} ${JSON.stringify(asked)}`,
	);
	const closed = await h.run("signup-switch", ["closed", ...args]);
	expect(
		closed.ok &&
			closed.said === "Stage: preview\nSign-up is closed." &&
			(await h.sql("SELECT signup_open AS n FROM settings"))[0]?.n === 0,
		"the switch opens and closes with one statement, and says what it read back",
	);
	await h.sql(
		"CREATE TRIGGER stuck AFTER UPDATE ON settings BEGIN UPDATE settings SET signup_open = 0; END",
	);
	const stuck = await h.run("signup-switch", ["open", ...args]);
	await h.sql("DROP TRIGGER stuck");
	expect(
		!stuck.ok && stuck.said.includes("Sign-up reads back as closed, not open."),
		"a switch that does not read back as asked fails",
	);
	await h.sql("DELETE FROM settings");
	for (const to of ["open", "closed"]) {
		const { ok, said } = await h.run("signup-switch", [to, ...args]);
		must(
			!ok &&
				said ===
					"Stage: preview\nThe settings row is missing, so sign-up is closed and nothing was changed. Put the row back (docs/runbooks/release.md, section 5), then run the same command again." &&
				(await h.sql("SELECT count(*) AS n FROM settings"))[0]?.n === 0,
			`${to}, without the settings row: ${said}`,
		);
	}
	const runbook = readFileSync(`${root}docs/runbooks/release.md`, "utf8");
	const [, back = ""] =
		/\{"sql":"(INSERT INTO settings [^"]*)"\}/.exec(runbook) ?? [];
	await h.sql(back);
	const closedAgain = await h.run("signup-switch", ["closed", ...args]);
	expect(
		closedAgain.ok && closedAgain.said === "Stage: preview\nSign-up is closed.",
		"without the settings row the switch says that it is missing and what to do, and the runbook's statement puts it back, closed",
	);
	const report = await h.run("report-docket", args);
	const [first, ...rest] = report.said.split("\n");
	const counts = JSON.parse(rest.join("\n")) as Record<string, unknown>;
	expect(
		first === "Stage: preview" &&
			counts.signups === 1 &&
			counts.signup_open === false &&
			typeof counts.release === "number" &&
			JSON.stringify(counts.requests_by_utc_day) === "{}" &&
			!/@|[0-9a-f]{32}/.test(report.said),
		"the report of a stage holds counts and no address or hash",
	);
	await h.sql("DELETE FROM signups");
	await h.control();
}

export async function session(
	h: LoadHarness,
	checks: LoadChecks,
	bundle: BundleFile,
) {
	const { expect, must } = checks;
	const { ok, said, bindings, ends } = await sessionEnds(h, checks, bundle);
	expect(
		!ok &&
			/Not connected, and nothing was read or written/.test(said) &&
			h.state.uploaded.startsWith(
				`/accounts/${ACCOUNT}/workers/scripts/civic-docket-load/edge-preview`,
			) &&
			JSON.stringify(bindings) ===
				JSON.stringify([
					{ name: "UNTIL", type: "plain_text", text: ends },
					{ name: "DB", type: "d1", id: DATABASE, raw: true },
				]),
		`Wrangler is told to open one binding, this database, in an edge preview with a deadline: ${JSON.stringify(bindings)}`,
	);
	const asked = [...new Set(h.state.requests)]
		.sort()
		.join(", ")
		.replaceAll(ACCOUNT, "…")
		.replaceAll(DATABASE, "…");
	expect(
		asked ===
			[
				"GET /accounts",
				"GET /accounts/…/d1/database/…",
				"GET /accounts/…/workers/scripts/civic-docket-preview/settings",
				"GET /accounts/…/workers/subdomain",
				"GET /accounts/…/workers/subdomain/edge-preview",
				"GET /exchange",
				"POST /accounts/…/workers/scripts/civic-docket-load/edge-preview",
			].join(", "),
		`and it deploys nothing: ${asked}`,
	);
	expect(
		(await h.control()).length === 0,
		"a session that fails has asked the database nothing",
	);
	const elsewhere = await h.load(bundle, undefined, {
		D1_PROXY: "http://proxy.example:80",
	});
	must(
		!elsewhere.ok && /D1_PROXY is the rehearsal's/.test(elsewhere.said),
		elsewhere.said,
	);
}
