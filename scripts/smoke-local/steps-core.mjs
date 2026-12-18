import assert from "node:assert/strict";
import fs from "node:fs";
import { localWorker } from "../local-worker.mjs";

export async function bootstrapWorker(t) {
	const { request, rpc, pass, bindings, state, outbound } = t;
	assert(
		fs.existsSync("dist/server/wrangler.json"),
		"Build before running local smoke",
	);
	fs.mkdirSync(state, { recursive: true });
	t.worker = await localWorker({ state, bindings, outbound });
	assert.deepEqual(
		await rpc("functions/municipalities/queries:list", {}, false),
		[],
	);
	const signIn = await request("/sign-in");
	assert.equal(signIn.status, 200);
	assert.match(await signIn.text(), /Sign in|Sign In/);
	pass(
		"built Worker serves the actual sign-in surface and fresh local D1 queries",
	);
}

export async function signUpAndIsolation(t) {
	const { request, rpc, pass, email } = t;
	const signup = await request("/api/auth/sign-up/email", {
		method: "POST",
		data: { email, password: t.password, name: "Smoke Resident" },
	});
	assert.equal(signup.status, 200);
	t.cookie = signup.headers
		.getSetCookie()
		.map((item) => item.split(";")[0])
		.join("; ");
	assert(t.cookie);
	assert.equal(
		(await (await request("/api/auth/get-session")).json()).user.email,
		email,
	);
	const userId = await rpc("functions/users/mutations:ensureFromIdentity");
	assert.equal((await rpc("functions/users/queries:current"))._id, userId);
	assert.equal(
		(
			await request("/api/rpc", {
				method: "POST",
				data: {
					path: "functions/stripe/mutations:applyEvent",
					args: {
						eventId: "forged",
						eventType: "ignored",
						change: { kind: "ignored" },
					},
				},
			})
		).status,
		404,
	);
	assert.equal(
		(
			await request("/api/rpc", {
				method: "POST",
				data: {
					path: "functions/jobs/operations:list",
					args: { state: "all" },
				},
				signedIn: false,
			})
		).status,
		403,
	);
	assert.equal(
		(
			await request("/api/rpc", {
				method: "POST",
				data: {
					path: "functions/jobs/operations:list",
					args: { state: "all" },
				},
			})
		).status,
		403,
	);
	pass(
		"Better Auth sessions isolate accounts and deny internal billing and non-admin job access",
	);
	t.data.userId = userId;
}

export async function coverageAndSubscription(t) {
	const { rpc, sql, pass, source } = t;
	const { userId } = t.data;
	await sql(
		"UPDATE app_records SET body=json_set(body,'$.isAdmin',json('true'),'$.billingMode','test','$.stripeSubscriptionId','sub_local_smoke') WHERE id=?",
		userId,
	);
	const municipalityId = await rpc(
		"functions/municipalities/mutations:create",
		{
			name: "Local Smoke Borough",
			state: "Connecticut",
			platform: "generic",
			meetingsPageUrl: `${source}/meetings`,
			websiteUrl: source,
			isVerified: true,
			scrapeConfig: {
				meetingListSelector: ".meeting",
				dateSelector: ".date",
				contentSelector: "main",
				frequencyHours: 24,
			},
		},
	);
	assert.deepEqual(
		await rpc("functions/municipalities/queries:list", {}, false),
		[],
	);
	await sql(
		"UPDATE app_records SET body=json_set(body,'$.coverageStatus','published') WHERE id=?",
		municipalityId,
	);
	assert.equal(
		(await rpc("functions/municipalities/queries:list", {}, false))[0]._id,
		municipalityId,
	);
	const subscriptionId = await rpc("functions/subscriptions/mutations:create", {
		municipalityId,
		alertFrequency: "daily",
		emailEnabled: true,
	});
	assert.equal(
		(await rpc("functions/subscriptions/queries:listByUser"))[0].municipality
			._id,
		municipalityId,
	);
	pass("coverage visibility and subscriptions persist in native D1 procedures");
	t.data.municipalityId = municipalityId;
	t.data.subscriptionId = subscriptionId;
}

export async function outboundDisabled(t) {
	const { rpc, row, drain, meeting, pass, network, source } = t;
	const { municipalityId } = t.data;
	const disabled = await meeting(municipalityId, "Disabled outbound source", {
		sourceUrl: `${source}/disabled.pdf`,
	});
	await drain();
	assert.match(
		(await row(disabled)).processingError,
		/Outbound requests are disabled/,
	);
	assert.equal(network.length, 0);
	const disabledScrape = await rpc(
		"functions/scrapeJobs/mutations:triggerScrape",
		{ municipalityId },
	);
	assert.equal(disabledScrape.success, false);
	assert.equal(network.length, 0);
	pass(
		"OUTBOUND_ENABLED=false prevents source hydration, scraping and even DNS egress",
	);
}
