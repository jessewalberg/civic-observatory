import { SIGNUP } from "../src/lib/limits";
import {
	HOUR,
	type SignupCtx,
	sha256,
	tokenIn,
	withToken,
} from "./check-signup-context";
import { read } from "./harness";

const statusCount = (list: { status: number }[], code: number) =>
	list.filter((answer) => answer.status === code).length;

async function limitsBurstAndIpv6(ctx: SignupCtx) {
	await ctx.clear();
	const mine = await Promise.all(
		Array.from({ length: 50 }, (_, at) =>
			ctx.signUp(`burst-${at}@example.com`, "192.0.2.1"),
		),
	);
	const now = await ctx.counts();
	ctx.expect(
		statusCount(mine, 200) === SIGNUP.perClient &&
			statusCount(mine, 429) === 50 - SIGNUP.perClient &&
			now.signups === SIGNUP.perClient &&
			now.attempts === SIGNUP.perClient,
		`of 50 at once from one address, ${statusCount(mine, 200)} are stored and ${statusCount(mine, 429)} answer 429`,
	);
	const refused = mine.find((answer) => answer.status === 429);
	const wait = Number(refused?.headers.get("retry-after"));
	ctx.expect(
		wait > 3500 &&
			wait <= 3600 &&
			refused?.headers.get("cache-control") === "no-store",
		`a refused one says to wait ${wait} seconds`,
	);
	await ctx.clear();
	const network = await Promise.all(
		Array.from({ length: 12 }, (_, at) =>
			ctx.signUp(`six-${at}@example.com`, `2001:db8:1:2::${at + 1}`),
		),
	);
	const neighbour = await ctx.signUp(
		"neighbour@example.com",
		"2001:db8:1:3::1",
	);
	ctx.expect(
		statusCount(network, 200) === SIGNUP.perClient && neighbour.status === 200,
		"an IPv6 /64 is one caller, its neighbour another",
	);
	await ctx.clear();
	const mapped = [];
	for (let at = 0; at < 6; at++)
		mapped.push(
			await ctx.signUp(
				`mapped-${at}@example.com`,
				at % 2 ? "192.0.2.9" : "::ffff:192.0.2.9",
			),
		);
	ctx.expect(
		statusCount(mapped, 200) === SIGNUP.perClient,
		"an IPv4 address written as IPv6 is the same caller",
	);
}

export async function limits(ctx: SignupCtx) {
	await limitsBurstAndIpv6(ctx);
	await ctx.clear();
	const all = await Promise.all(
		Array.from({ length: 100 }, (_, at) =>
			ctx.signUp(`all-${at}@example.com`, `198.51.100.${at + 1}`),
		),
	);
	let now = await ctx.counts();
	ctx.expect(
		statusCount(all, 200) === SIGNUP.inAll &&
			statusCount(all, 429) === 100 - SIGNUP.inAll &&
			now.signups === SIGNUP.inAll &&
			now.attempts === SIGNUP.inAll,
		`of 100 at once from 100 addresses, ${statusCount(all, 200)} are stored and ${statusCount(all, 429)} answer 429`,
	);
	await ctx.clear();
	const same = await Promise.all(
		Array.from({ length: 50 }, (_, at) =>
			ctx.signUp("one@example.com", `203.0.113.${Math.floor(at / 5) + 1}`),
		),
	);
	now = await ctx.counts();
	const [own] = await ctx
		.app()
		.sql("SELECT count(DISTINCT token_hash) AS n FROM signups");
	ctx.expect(
		statusCount(same, 200) === 50 &&
			now.signups === 50 &&
			now.attempts === 50 &&
			own?.n === 50,
		"50 at once with one email: 50 submissions, each with its own token",
	);
	await ctx.clear();
	for (let at = 0; at < SIGNUP.perClient; at++)
		await ctx.signUp(`roll-${at}@example.com`, "192.0.2.20");
	ctx.must(
		(await ctx.signUp("roll-x@example.com", "192.0.2.20")).status === 429,
		"the sixth is refused",
	);
	await ctx
		.app()
		.sql(
			"UPDATE signup_attempts SET at = at - ?1 WHERE id = (SELECT id FROM signup_attempts ORDER BY at LIMIT 1)",
			HOUR,
		);
	const sixth = await ctx.signUp("roll-y@example.com", "192.0.2.20");
	const seventh = await ctx.signUp("roll-z@example.com", "192.0.2.20");
	ctx.expect(
		sixth.status === 200 && seventh.status === 429,
		"when the first is an hour old there is one place, and only one",
	);
	await ctx.app().sql("UPDATE signup_attempts SET at = at - ?1", HOUR);
	await read(ctx.app(), "/terms");
	let left = 1;
	for (let tries = 0; tries < 40 && left > 0; tries++) {
		left = (await ctx.counts()).attempts;
		if (left > 0) await new Promise((resolve) => setTimeout(resolve, 50));
	}
	ctx.expect(
		left === 0,
		"the next page request deletes every caller's hash whose hour is over",
	);
	await ctx.clear();
}

export async function own(ctx: SignupCtx) {
	const first = await ctx.signUp("First@Example.com ", "192.0.2.30");
	const [stored] = await ctx.app().sql("SELECT email FROM signups");
	ctx.expect(
		stored?.email === "first@example.com",
		"an email is stored trimmed and in lower case",
	);
	const rowOf = async (token: string) =>
		JSON.stringify(
			await ctx
				.app()
				.sql("SELECT * FROM signups WHERE token_hash = ?1", sha256(token)),
		);
	const mine = tokenIn(first.text);
	const before = await rowOf(mine);
	const second = await ctx.signUp("FIRST@example.COM", "192.0.2.31", (body) =>
		body.replace("builder_developer", "resident"),
	);
	const theirs = tokenIn(second.text);
	const [pair] = await ctx
		.app()
		.sql(
			"SELECT count(*) AS n, count(DISTINCT email) AS emails, count(DISTINCT role) AS roles FROM signups",
		);
	ctx.expect(
		pair?.n === 2 &&
			pair.emails === 1 &&
			pair.roles === 2 &&
			(await rowOf(mine)) === before,
		"the same email again is a row of its own, and the first one stays as it was",
	);
	const asked = () =>
		ctx
			.app()
			.sql("SELECT token_hash FROM signups WHERE paid_intent_at IS NOT NULL");
	await ctx.send(
		ctx.calls.intent,
		withToken(ctx.calls.intent, theirs),
		"192.0.2.31",
	);
	const marked = await asked();
	ctx.expect(
		marked.length === 1 &&
			marked[0]?.token_hash === sha256(theirs) &&
			(await rowOf(mine)) === before,
		"a token marks the intent of its own submission, and of no other",
	);
	const when = await rowOf(theirs);
	await new Promise((resolve) => setTimeout(resolve, 5));
	await ctx.send(
		ctx.calls.intent,
		withToken(ctx.calls.intent, theirs),
		"192.0.2.31",
	);
	ctx.expect((await rowOf(theirs)) === when, "and only once");
	await ctx.send(
		ctx.calls.remove,
		withToken(ctx.calls.remove, theirs),
		"192.0.2.31",
	);
	ctx.expect(
		(await rowOf(theirs)) === "[]" && (await rowOf(mine)) === before,
		"a token removes its own submission, and no other",
	);
	await ctx.send(
		ctx.calls.remove,
		withToken(ctx.calls.remove, "f".repeat(64)),
		"192.0.2.31",
	);
	ctx.expect(
		(await rowOf(mine)) === before &&
			(
				await ctx.send(
					ctx.calls.intent,
					withToken(ctx.calls.intent, theirs),
					"192.0.2.31",
				)
			).status === 404,
		"a token that is gone, or never was, does nothing",
	);
	await ctx.clear();
}

const WORLDS = ["absent", "present", "asked", "removed", "twice"] as const;
type World = (typeof WORLDS)[number];
type Step = readonly ["A" | "B", "signup" | "intent" | "remove"];
const ADDRESS = { A: "192.0.2.81", B: "2001:db8:9:9::1" };
const NEVER = "e".repeat(64);
const says = (order: Step[]) =>
	order.map(([client, action]) => `${client} ${action}`).join(", ");

function buildMembershipOrders(must: SignupCtx["must"]) {
	const clients = ["A", "B"] as const;
	const actions = ["signup", "intent", "remove"] as const;
	const steps: Step[] = clients.flatMap((client) =>
		actions.map((action) => [client, action] as const),
	);
	const tokenSteps = steps.filter(([, action]) => action !== "signup");
	const three = (from: Step[]) =>
		from.flatMap((one) =>
			from.flatMap((two) => from.map((last) => [one, two, last])),
		);
	const withTokens = three(tokenSteps).map((rest) => [
		["A", "signup"] as const,
		["B", "signup"] as const,
		...rest,
	]);
	const byTwo: Step[][] = [...three(steps), ...withTokens];
	const orders: Step[][] = [...byTwo, ...withTokens];
	must(
		(["A", "B"] as const).every((one) =>
			withTokens.some(
				([, , first, then]) =>
					first?.join() === `${one},remove` &&
					then?.join() === `${one === "A" ? "B" : "A"},intent`,
			),
		),
		"removing with one token and asking with the other is among the orders, both ways",
	);
	return { withTokens, byTwo, orders };
}

async function seedWorld(ctx: SignupCtx, world: World, email: string) {
	const prior: string[] = [];
	if (world === "absent") return prior;
	for (let time = 0; time < (world === "twice" ? 2 : 1); time++)
		prior.push(tokenIn((await ctx.signUp(email, "192.0.2.80")).text));
	const token = prior[0] as string;
	if (world === "asked" || world === "removed")
		await ctx.send(
			ctx.calls.intent,
			withToken(ctx.calls.intent, token),
			"192.0.2.80",
		);
	if (world === "removed")
		await ctx.send(
			ctx.calls.remove,
			withToken(ctx.calls.remove, token),
			"192.0.2.80",
		);
	await ctx.app().sql("DELETE FROM signup_attempts");
	return prior;
}

async function runOrder(
	ctx: SignupCtx,
	world: World,
	email: string,
	order: Step[],
	from: (client: "A" | "B") => string,
) {
	await ctx.clear();
	const prior = await seedWorld(ctx, world, email);
	const rows = async () =>
		JSON.stringify(
			(await ctx.app().sql("SELECT * FROM signups ORDER BY id")).filter(
				({ token_hash }) => prior.some((token) => sha256(token) === token_hash),
			),
		);
	const theirs = await rows();
	const tokens = { A: NEVER, B: NEVER };
	const answers: string[] = [];
	const requests: string[] = [];
	for (const [client, action] of order) {
		const answer =
			action === "signup"
				? await ctx.signUp(email, from(client))
				: await ctx.send(
						ctx.calls[action],
						withToken(ctx.calls[action], tokens[client]),
						from(client),
					);
		if (action === "signup") tokens[client] = tokenIn(answer.text);
		requests.push(answer.headers.get("x-request-id") ?? "");
		answers.push(
			JSON.stringify([
				answer.status,
				answer.text.replace(/[0-9a-f]{64}/g, "T"),
				[...answer.headers]
					.filter(([name]) => !["date", "x-request-id"].includes(name))
					.map(([name, value]) => [
						name,
						value.replace(/nonce-[0-9a-f]{32}/, "nonce"),
					])
					.sort(),
			]),
		);
	}
	ctx.must(
		(await rows()) === theirs,
		`${world}: ${order.join(" ")} changed somebody else's sign-up`,
	);
	return { calls: answers, requests };
}

async function checkMembershipWorkAndTiming(
	ctx: SignupCtx,
	orders: Step[][],
	seen: Map<string, { calls: string[]; requests: string[] }[]>,
) {
	const absent = seen.get("absent") ?? [];
	await new Promise((resolve) => setTimeout(resolve, 500));
	const work = new Map<string, string>();
	for (const line of ctx.app().lines)
		if (line.startsWith("{")) {
			const { requestId, database } = JSON.parse(line) as {
				requestId?: string;
				database?: { rows_read: number; rows_written: number };
			};
			if (requestId && database)
				work.set(requestId, `${database.rows_read}/${database.rows_written}`);
		}
	for (const world of WORLDS)
		for (const [index, order] of orders.entries())
			for (const [call, id] of (
				seen.get(world)?.[index]?.requests ?? []
			).entries())
				ctx.must(
					work.has(id) &&
						work.get(id) === work.get(absent[index]?.requests[call] ?? ""),
					`D1's work tells whether an address was there: ${world}, ${says(order)}, call ${call + 1}: ${work.get(id)} rows and not ${work.get(absent[index]?.requests[call] ?? "")}`,
				);
	ctx.expect(
		true,
		"D1 reads and writes the same number of rows for each of them",
	);
	await ctx.clear();
	const times: Record<"absent" | "present", number[]> = {
		absent: [],
		present: [],
	};
	for (let round = 0; round < 60; round++)
		for (const world of ["absent", "present"] as const) {
			const email = `time-${round}-${world}@example.com`;
			if (world === "present") await ctx.signUp(email, "192.0.2.80");
			await ctx.app().sql("DELETE FROM signup_attempts");
			const started = performance.now();
			await ctx.signUp(email, "192.0.2.81");
			times[world].push(performance.now() - started);
			await ctx.app().sql("DELETE FROM signup_attempts");
		}
	const median = (list: number[]) =>
		[...list].sort((a, b) => a - b)[Math.floor(list.length / 2)] as number;
	const [without, with_] = [median(times.absent), median(times.present)];
	ctx.expect(
		with_ / without < 2 && without / with_ < 2,
		`a sign-up takes as long for an address that was there (median ${with_.toFixed(1)} ms) as for one that was not (${without.toFixed(1)} ms)`,
	);
	await ctx.clear();
}

export async function membership(ctx: SignupCtx) {
	const { withTokens, byTwo, orders } = buildMembershipOrders(ctx.must);
	const seen = new Map<string, { calls: string[]; requests: string[] }[]>();
	let at = 0;
	let made = 0;
	for (const world of WORLDS) {
		const all: { calls: string[]; requests: string[] }[] = [];
		for (const [index, order] of orders.entries()) {
			const from = (client: "A" | "B") =>
				ADDRESS[index < byTwo.length ? client : "A"];
			at += 1;
			const result = await runOrder(
				ctx,
				world,
				`member-${at}@example.com`,
				order,
				from,
			);
			made += order.length;
			all.push(result);
		}
		seen.set(world, all);
	}
	const absent = seen.get("absent") ?? [];
	for (const world of WORLDS)
		for (const [index, order] of orders.entries()) {
			const here = seen.get(world)?.[index]?.calls ?? [];
			for (const [call, answer] of here.entries())
				ctx.must(
					answer === absent[index]?.calls[call],
					`an answer tells whether an address was there: ${world}, ${says(order)}, call ${call + 1}: ${answer.slice(0, 90)} and not ${absent[index]?.calls[call]?.slice(0, 90)}`,
				);
		}
	ctx.expect(
		true,
		`${byTwo.length} orders of calls by two clients and ${withTokens.length} by one with two tokens, in ${WORLDS.length} cases (${made} calls): status, body and headers are the same whether the address was there before or not, and nobody else's sign-up changes`,
	);
	await checkMembershipWorkAndTiming(ctx, orders, seen);
}
