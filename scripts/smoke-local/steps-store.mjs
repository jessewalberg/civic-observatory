import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

export async function transactionConflicts(t) {
	const { sql, row, pass, state } = t;
	const { meetingId, municipalityId, userId } = t.data;
	// Exercise the real transaction implementation against the same native D1.
	const require = createRequire(import.meta.url);
	const { build } = await import(
		pathToFileURL(
			require.resolve("esbuild", {
				paths: [path.dirname(require.resolve("vite/package.json"))],
			}),
		).href
	);
	const storeFile = path.join(state, "store.mjs");
	await build({
		stdin: {
			contents: `export {DataStore,WriteConflict} from ${JSON.stringify(path.resolve("server/database.ts"))};`,
			resolveDir: process.cwd(),
		},
		outfile: storeFile,
		bundle: true,
		platform: "node",
		format: "esm",
		packages: "external",
	});
	const { DataStore, WriteConflict } = await import(
		pathToFileURL(storeFile).href
	);
	const reader = new DataStore(t.worker.db.withSession("first-primary"), false);
	await reader.find(userId);
	const writer = new DataStore(t.worker.db.withSession("first-primary"), true);
	await writer.update(userId, { lastLoginAt: Date.now() });
	await sql(
		"UPDATE app_records SET body=json_set(body,'$.updatedAt',?) WHERE id=?",
		Date.now(),
		municipalityId,
	);
	await reader.finish();
	await writer.finish();
	const a = new DataStore(t.worker.db.withSession("first-primary"), true),
		b = new DataStore(t.worker.db.withSession("first-primary"), true);
	await a.update(meetingId, { title: "Committed title" });
	await b.update(meetingId, { title: "Stale title" });
	b.jobs.push({
		id: "must-rollback",
		path: "missing:procedure",
		args: "{}",
		due: 0,
	});
	await a.finish();
	await assert.rejects(b.finish(), WriteConflict);
	assert.equal((await row(meetingId)).title, "Committed title");
	assert.equal(
		await t.worker.db
			.prepare("SELECT id FROM jobs WHERE id='must-rollback'")
			.first(),
		null,
	);
	pass(
		"unrelated native D1 writes do not abort reads or account writes; same-collection stale writes still roll back their entire record/outbox batch",
	);
	t.data.a = a;
}

export async function stripeWebhooks(t) {
	const { request, rpc, webhook } = t;
	const { municipalityId } = t.data;
	assert.equal(
		(
			await request("/api/webhooks/stripe", {
				method: "POST",
				signedIn: false,
				headers: { "stripe-signature": "invalid" },
				body: "{}",
			})
		).status,
		400,
	);
	const active = {
		id: "evt_local_active",
		type: "customer.subscription.updated",
		livemode: false,
		data: {
			object: {
				id: "sub_local_smoke",
				status: "active",
				items: { data: [{ current_period_end: 1800000000 }] },
			},
		},
	};
	const duringScrape = await Promise.all([
		rpc("functions/scrapeJobs/mutations:triggerScrape", { municipalityId }),
		...Array.from({ length: 8 }, () =>
			rpc("functions/municipalities/queries:list", {}, false),
		),
		webhook(active),
	]);
	assert.equal(duringScrape.at(-1).status, 200);
	const upgraded = await rpc("functions/users/queries:current");
	assert.equal(upgraded.tier, "pro");
	assert.equal(upgraded.stripeCurrentPeriodEnd, 1800000000000);
	assert.equal(
		(
			await webhook({
				id: "evt_local_live",
				type: "customer.subscription.deleted",
				livemode: true,
				data: { object: { id: "sub_local_smoke" } },
			})
		).status,
		400,
	);
	assert.equal((await rpc("functions/users/queries:current")).tier, "pro");
	assert.equal(
		(
			await webhook({
				id: "evt_local_deleted",
				type: "customer.subscription.deleted",
				livemode: false,
				data: { object: { id: "sub_local_smoke" } },
			})
		).status,
		200,
	);
	assert.equal((await rpc("functions/users/queries:current")).tier, "free");
	assert.equal((await webhook(active)).status, 200);
	assert.equal((await rpc("functions/users/queries:current")).tier, "free");
	const receipts = (
		await t.worker.db
			.prepare("SELECT event_id FROM stripe_events ORDER BY event_id")
			.all()
	).results;
	assert.deepEqual(
		receipts.map((item) => item.event_id),
		["evt_local_active", "evt_local_deleted"],
	);
}

export async function stripeMissingMapping(t) {
	const { webhook, pass } = t;
	const missingEvent = {
		id: "evt_missing_mapping",
		type: "customer.subscription.updated",
		livemode: false,
		data: {
			object: {
				id: "sub_missing",
				status: "active",
				items: { data: [{ current_period_end: 1800000000 }] },
			},
		},
	};
	assert.equal((await webhook(missingEvent)).status, 503);
	assert.equal(
		await t.worker.db
			.prepare(
				"SELECT event_id FROM stripe_events WHERE event_id='evt_missing_mapping'",
			)
			.first(),
		null,
	);
	pass(
		"public reads and signed Stripe webhooks survive concurrent scraping; event-ID replay cannot restore cancelled access, and failed application leaves no receipt",
	);
}
