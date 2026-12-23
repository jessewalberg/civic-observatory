import { spawnSync } from "node:child_process";
import {
	CALLER_CLASSES,
	PAGE_KINDS,
	REFERRER_BUCKETS,
} from "../src/lib/page-kind";
import {
	INTENT,
	MARK,
	type SignupCtx,
	STAGE,
	tokenIn,
	withToken,
} from "./check-signup-context";
import { read, root } from "./harness";

export async function emailDomains(ctx: SignupCtx) {
	for (const domain of [
		"example..com",
		"-example.com",
		"example-.com",
		"example.c-",
		"example._com",
		`${"x".repeat(64)}.com`,
	]) {
		const answer = await ctx.signUp(`a@${domain}`, "192.0.2.40");
		const now = await ctx.counts();
		ctx.expect(
			answer.status === 400 &&
				answer.headers.get("cache-control") === "no-store" &&
				now.signups === 0 &&
				now.attempts === 0,
			`bad domain ${domain} returns 400 without a row or attempt (got ${answer.status})`,
		);
	}
	const control = await ctx.signUp(
		`a+tag@${"x".repeat(63)}.a-b.com`,
		"192.0.2.40",
	);
	const now = await ctx.counts();
	ctx.expect(
		control.status === 200 && now.signups === 1 && now.attempts === 1,
		"a 63-character label and an internal hyphen are valid",
	);
	await ctx.clear();
}

async function buildHostileBodies(ctx: SignupCtx) {
	const bad: [string, (body: string) => string][] = [];
	for (const email of [
		"",
		"x",
		"x@y",
		"a b@example.com",
		"a@b@example.com",
		"<b>@example.com",
		"a,b@example.com",
		`${"x".repeat(250)}@example.com`,
		"a\\u0000@example.com",
		"a\\r\\nBcc:b@example.com",
	])
		bad.push([
			`the email ${JSON.stringify(email).slice(0, 40)}`,
			(body) => body.replace(MARK, email),
		]);
	bad.push([
		"a role that does not exist",
		(body) => body.replace("builder_developer", "constructor"),
	]);
	bad.push(["an empty role", (body) => body.replace("builder_developer", "")]);
	const [first] = await ctx
		.app()
		.sql("SELECT slug FROM towns ORDER BY town LIMIT 1");
	bad.push([
		"a town that does not exist",
		(body) => body.replace(`"${first?.slug}"`, '"atlantis"'),
	]);
	bad.push([
		"a town that is SQL",
		(body) => body.replace(`"${first?.slug}"`, `"x'); DROP TABLE signups;--"`),
	]);
	for (const raw of [
		"leak-a@example.com",
		'{"t":leak-b@example.com',
		'{"email":"leak-c@example.com"',
	]) {
		ctx.secrets.add(raw.match(/leak-\w@example\.com/)?.[0] ?? raw);
		bad.push([`the raw body ${raw}`, () => raw]);
	}
	bad.push(["no JSON", () => "{"]);
	bad.push(["an empty body", () => ""]);
	bad.push(["a list", () => "[]"]);
	bad.push(["a number", () => "7"]);
	ctx.secrets.add("leak-d@example.com");
	bad.push([
		"JSON the framework does not write",
		() => '{"leak-d@example.com":["leak-d@example.com"]}',
	]);
	bad.push([
		"JSON with a type the framework does not know",
		() => '{"t":{"t":999,"s":"leak-d@example.com"},"f":63,"m":[]}',
	]);
	return bad;
}

export async function hostile(ctx: SignupCtx) {
	const bad = await buildHostileBodies(ctx);
	for (const [at, [what, change]] of bad.entries()) {
		const answer = await ctx.send(
			ctx.calls.signup,
			change(ctx.calls.signup?.body ?? ""),
			`203.0.113.${at + 1}`,
		);
		ctx.must(
			answer.status >= 400 &&
				answer.status < 600 &&
				!/\bat .+:\d+:\d+|SQLITE|D1_ERROR|signup_/.test(answer.text),
			`${what} answers ${answer.status} and says nothing of the inside: ${answer.text.slice(0, 200)}`,
		);
	}
	let now = await ctx.counts();
	ctx.expect(
		now.signups === 0 && now.attempts === 0,
		`${bad.length} hostile submissions are refused, and nothing is stored or counted`,
	);
	ctx.must(
		(await ctx.signUp("plain@example.com", "192.0.2.40")).status === 200,
		"a plain sign-up still works",
	);
	await ctx.clear();
	const tokens = [
		"",
		"x",
		"0".repeat(63),
		`${"0".repeat(63)}g`,
		"' OR 1=1 --",
		"0".repeat(5000),
	];
	for (const token of tokens) {
		const intent = await ctx.send(
			ctx.calls.intent,
			withToken(ctx.calls.intent, token),
			"192.0.2.41",
		);
		const remove = await ctx.send(
			ctx.calls.remove,
			withToken(ctx.calls.remove, token),
			"192.0.2.41",
		);
		ctx.must(
			intent.status >= 400 && (remove.status === 200 || remove.status === 413),
			`the token ${token.slice(0, 20)}: ${intent.status} ${remove.status}`,
		);
	}
	now = await ctx.counts();
	ctx.expect(
		now.signups === 0 && now.intents === 0,
		`${tokens.length} tokens that are not one record and remove nothing`,
	);
	const foreign = await ctx.send(
		ctx.calls.signup,
		ctx.calls.signup?.body ?? "",
		"192.0.2.42",
		{
			origin: "https://elsewhere.example",
			"sec-fetch-site": "cross-site",
		},
	);
	ctx.expect(
		foreign.status === 403 && (await ctx.counts()).signups === 0,
		"a call from another site is refused",
	);
	const get = await ctx.app().send(ctx.calls.signup?.path ?? "", {
		headers: { accept: "application/json", "x-tsr-serverfn": "true" },
	});
	ctx.expect(
		get.status >= 400 && (await ctx.counts()).signups === 0,
		`a GET of the sign-up's path answers ${get.status}`,
	);
}

export async function honeypot(ctx: SignupCtx) {
	const page = await ctx.browser.newPage();
	await page.goto(ctx.app().base());
	await ctx.fill(page, "robot@example.com");
	ctx.expect(
		(await page
			.locator('[aria-hidden="true"] input[name="company"][tabindex="-1"]')
			.count()) === 1,
		"the hidden field is out of the tab order and hidden from a screen reader",
	);
	await page.evaluate(() => {
		const field = document.querySelector<HTMLInputElement>(
			'input[name="company"]',
		);
		if (field) field.value = "Robots Inc";
	});
	await page.click('button[type="submit"]:has-text("Sign up")');
	await page.getByRole("button", { name: INTENT }).waitFor();
	const now = await ctx.counts();
	ctx.expect(
		now.signups === 0 && now.attempts === 0,
		"whoever fills the hidden field is answered, and nothing is stored",
	);
	await page.close();
}

export async function closedRow(ctx: SignupCtx) {
	await ctx.open(0);
	const answer = await ctx.signUp("late@example.com", "192.0.2.50");
	ctx.expect(
		answer.status === 403 &&
			answer.text.includes("closed") &&
			(await ctx.counts()).signups === 0 &&
			(await ctx.counts()).attempts === 0,
		"with the row closed, a submission is refused and stores nothing",
	);
	const refused = await ctx
		.app()
		.sql("SELECT count FROM counters WHERE kind = 'signup_limited'");
	await ctx.signUp("late2@example.com", "192.0.2.50");
	ctx.expect(
		JSON.stringify(refused) ===
			JSON.stringify(
				await ctx
					.app()
					.sql("SELECT count FROM counters WHERE kind = 'signup_limited'"),
			),
		"and is not counted as one past a limit",
	);
	await ctx.open(1);
	const tabs = await ctx.browser.newPage();
	await tabs.goto(ctx.app().base());
	await ctx.fill(tabs, "late3@example.com");
	await ctx.open(0);
	await tabs.click('button[type="submit"]:has-text("Sign up")');
	await tabs.getByText("Sign-up is not open now.").waitFor();
	ctx.expect(true, "a page that was open when it closed says so");
	await tabs.close();
	await ctx.open(1);
	ctx.expect(
		(await ctx.signUp("early@example.com", "192.0.2.51")).status === 200,
		"the row opens it again, without a deploy",
	);
	await ctx.clear();

	const states = async () => {
		const health = (await (await ctx.app().send("/api/health")).json()) as {
			signup?: string;
		};
		const { html } = await read(ctx.app(), "/");
		return `${health.signup}, ${html.includes("Sign-up is not open yet.") ? "closed" : "open"}`;
	};
	ctx.must(
		(await states()) === "open, open",
		`with its key: ${await states()}`,
	);
	await ctx.app().configure({ bindings: { APP_ENV: "preview" } });
	ctx.expect(
		(await states()) === "closed, closed",
		`a stage without the secret says that sign-up is closed, whatever the row says (health, page: ${await states()})`,
	);
	const none = await ctx.signUp("keyless@example.com", "192.0.2.52");
	ctx.expect(
		none.status === 403 && (await ctx.counts()).signups === 0,
		"a stage without the secret answers as closed and stores nothing",
	);
	await ctx.app().configure({
		bindings: { APP_ENV: "preview", SIGNUP_CLIENT_KEY: "short" },
	});
	ctx.expect(
		(await ctx.signUp("shortkey@example.com", "192.0.2.53")).status === 403 &&
			(await states()) === "closed, closed",
		"a short secret is no secret",
	);
	await ctx.app().configure({ bindings: STAGE, noData: true });
	const broken = await ctx.signUp("broken@example.com", "192.0.2.54");
	const brokenIntent = await ctx.send(
		ctx.calls.intent,
		withToken(ctx.calls.intent, "a".repeat(64)),
		"192.0.2.54",
	);
	ctx.expect(
		broken.status === 503 &&
			brokenIntent.status === 503 &&
			!/no such table|D1_ERROR|SQLITE/i.test(broken.text + brokenIntent.text),
		"when D1 cannot answer, the calls answer 503 and say nothing of the inside",
	);
	await ctx.app().configure({ bindings: STAGE });
}

export async function report(ctx: SignupCtx) {
	await ctx.clear();
	const emails = ["one@example.com", "two@example.com", "three@example.com"];
	const tokens = [];
	for (const [at, email] of emails.entries())
		tokens.push(tokenIn((await ctx.signUp(email, `192.0.2.${60 + at}`)).text));
	const again = await ctx.signUp("one@example.com", "192.0.2.70", (body) =>
		body.replace("builder_developer", "resident"),
	);
	for (const token of [tokens[0] as string, tokenIn(again.text)])
		await ctx.send(
			ctx.calls.intent,
			withToken(ctx.calls.intent, token),
			"192.0.2.60",
		);
	for (const path of [
		"/",
		"/?kind=decision",
		"/method",
		"/privacy",
		"/no-such-page",
		"/pricing",
	])
		await read(ctx.app(), path);
	await ctx.app().send("/terms", { method: "HEAD" });
	await new Promise((resolve) => setTimeout(resolve, 500));
	const printed = await ctx
		.app()
		.whileStopped(() =>
			spawnSync(
				process.execPath,
				["scripts/report-docket.ts", "--state", ctx.app().state],
				{ cwd: root, encoding: "utf8" },
			),
		);
	const text = `${printed.stdout}${printed.stderr}`;
	const [stage, ...counts] = printed.stdout.split("\n");
	ctx.must(stage === "Stage: local", "the report says whose counts they are");
	const reportData = JSON.parse(counts.join("\n")) as Record<
		string,
		unknown
	> & {
		requests_by_utc_day: Record<string, Record<string, number>>;
	};
	const [day = "", kinds = {}] =
		Object.entries(reportData.requests_by_utc_day)[0] ?? [];
	ctx.expect(
		[-120_000, 0]
			.map((ago) => new Date(Date.now() + ago).toISOString().slice(0, 10))
			.includes(day) && !("requests_by_day" in reportData),
		"the report names its days as UTC's, and they are",
	);
	ctx.expect(
		reportData.submissions === 4 &&
			reportData.signups === 3 &&
			reportData.professional_signups === 3 &&
			reportData.non_professional_signups === 0 &&
			JSON.stringify(reportData.signups_by_role) ===
				'{"builder_developer":3}' &&
			reportData.paid_intents === 1 &&
			reportData.professional_paid_intents === 1 &&
			JSON.stringify(reportData.paid_intents_by_role) ===
				'{"builder_developer":1}' &&
			reportData.signup_open === true,
		"the report counts each email once, by the role of its earliest row, rolls up professional sign-ups, and counts an intent once an email",
	);
	const [firstTown] = Object.entries(
		reportData.signups_by_town as Record<string, number>,
	);
	ctx.expect(firstTown?.[1] === 3, "the report counts sign-ups by town");
	ctx.expect(
		Object.keys(kinds).every((kind) =>
			[
				"home",
				"list",
				"item",
				"town",
				"method",
				"privacy",
				"terms",
				"signup_limited",
			].includes(kind),
		) &&
			(kinds.home ?? 0) > 0 &&
			kinds.list === 1 &&
			kinds.method === 1 &&
			kinds.privacy === 1 &&
			kinds.terms === 1,
		"page requests are counted by kind: a GET answered 200, and not a HEAD, a 404 or a 410",
	);
	ctx.expect(
		!/@|[0-9a-f]{32}|192\.0\.2|2001:db8/.test(text),
		"the report holds no email, address, token or hash",
	);
}

export async function nothingKept(ctx: SignupCtx) {
	const records = ctx.app().lines.filter((line) => line.startsWith("{"));
	const said = ctx.app().lines.join("\n");
	const raw = ctx
		.app()
		.lines.filter((line) => line.trim() && !line.startsWith("{"));
	ctx.expect(
		raw.length === 0,
		`the Worker logs records and nothing else${raw.length > 0 ? `, but logged:\n${raw.slice(0, 8).join("\n")}` : ""}`,
	);
	ctx.expect(records.length > 100, `${records.length} requests were recorded`);
	const parsed = records.map(
		(line) => JSON.parse(line) as Record<string, unknown>,
	);
	const keys = new Set(parsed.flatMap((record) => Object.keys(record)));
	const allowedKinds = new Set<string>(["", ...PAGE_KINDS]);
	const allowedCallers = new Set<string>(CALLER_CLASSES);
	const allowedReferrers = new Set<string>(REFERRER_BUCKETS);
	ctx.expect(
		[...keys].every((key) =>
			[
				"message",
				"timestamp",
				"severity",
				"app",
				"environment",
				"release",
				"requestId",
				"route",
				"method",
				"status",
				"elapsedMs",
				"pageKind",
				"callerClass",
				"referrerBucket",
				"errorTag",
				"database",
			].includes(key),
		) &&
			parsed.every(
				(record) =>
					!("route" in record) ||
					(allowedKinds.has(String(record.pageKind)) &&
						allowedCallers.has(String(record.callerClass)) &&
						allowedReferrers.has(String(record.referrerBucket))),
			),
		"a record holds allowlisted fields and bucket values only",
	);
	for (const secret of ctx.secrets)
		ctx.must(
			!said.toLowerCase().includes(secret.trim().toLowerCase()),
			`a record holds ${secret}`,
		);
	ctx.expect(
		!/@example|\/item\/|\?town|_fn\//i.test(said) && !/[0-9a-f]{64}/.test(said),
		`none of ${ctx.secrets.size} emails and addresses, no path, token or hash is in what the Worker logged`,
	);
	const other = JSON.stringify(
		await Promise.all(
			["signup_attempts", "counters", "releases", "settings"].map((table) =>
				ctx.app().sql(`SELECT * FROM ${table}`),
			),
		),
	);
	ctx.expect(
		!/@|192\.0\.2|198\.51|203\.0\.113|2001:db8/.test(other),
		"D1 holds an email only as a sign-up's own, and an address nowhere",
	);
	const everything = JSON.stringify(
		await ctx.app().sql("SELECT * FROM signups"),
	);
	ctx.expect(
		!/192\.0\.2|198\.51|203\.0\.113|2001:db8|127\.0\.0\.1/.test(everything),
		"a sign-up holds no address",
	);
	ctx.expect(
		ctx.app().egress.length === 0,
		"the Worker sent no request anywhere, so no email",
	);
}
