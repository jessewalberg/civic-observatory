import assert from "node:assert/strict";
import { localWorker } from "../local-worker.mjs";

export async function jobFailureReporting(t) {
	const { request, rpc, sql, drain, pass } = t;
	await sql(
		"INSERT INTO jobs(id,path,args,due_at) VALUES('bad-path','missing:procedure','{}',0)",
	);
	await sql(
		"INSERT INTO jobs(id,path,args,due_at) VALUES('bad-json','missing:procedure','not-json',0)",
	);
	await drain();
	const failures = (
		await t.worker.db
			.prepare("SELECT id,error FROM jobs WHERE id IN ('bad-path','bad-json')")
			.all()
	).results;
	assert.equal(failures.length, 2);
	assert.notEqual(failures[0].error, failures[1].error);
	assert(failures.some((item) => item.error.includes("Unknown endpoint")));
	assert(failures.some((item) => item.error.includes("SyntaxError")));
	const health = await rpc("functions/jobs/operations:list", {
		state: "attention",
		limit: 100,
	});
	assert(health.some((job) => job.id === "bad-path" && job.state === "failed"));
	assert(
		(
			await rpc("functions/jobs/operations:attempts", { jobId: "bad-json" })
		)[0].error.includes("SyntaxError"),
	);
	const jobsPage = await request("/admin/jobs");
	assert.equal(jobsPage.status, 200);
	assert.match(await jobsPage.text(), /Background jobs/);
	await sql(
		"INSERT INTO jobs(id,path,args,due_at,state,attempts,error) VALUES('exhausted','missing:procedure','{}',0,'failed',5,'old failure')",
	);
	assert(
		(
			await rpc("functions/jobs/operations:list", {
				state: "attention",
				limit: 100,
			})
		).some((job) => job.id === "exhausted"),
	);
	assert.equal(
		(
			await request("/api/rpc", {
				method: "POST",
				data: {
					path: "functions/jobs/operations:retry",
					args: {
						jobId: "exhausted",
						externalEffectsChecked: false,
						reconciliation: "Provider results checked",
					},
				},
			})
		).status,
		400,
	);
	await rpc("functions/jobs/operations:retry", {
		jobId: "exhausted",
		externalEffectsChecked: true,
		reconciliation: "Local invalid endpoint; no external effect occurred",
	});
	await drain();
	assert.equal(
		(
			await t.worker.db
				.prepare("SELECT attempts FROM jobs WHERE id='exhausted'")
				.first()
		).attempts,
		6,
	);
	pass(
		"admin job page exposes distinct real errors and exhausted work; reconciled retries remain available beyond five attempts",
	);
}

export async function workerKillRecovery(t) {
	const {
		request,
		rpc,
		sql,
		row,
		drain,
		meeting,
		pass,
		pause,
		network,
		bindings,
		source,
		state,
		outbound,
	} = t;
	const { municipalityId } = t.data;
	await sql(
		"INSERT INTO jobs(id,path,args,due_at,state,attempts,lease_until,started_at,error) VALUES('claim-only','missing:procedure','{}',0,'running',1,0,0,'Running; interruption will require reconciliation')",
	);
	await t.worker.scheduled();
	assert.equal(
		(
			await rpc("functions/jobs/operations:attempts", { jobId: "claim-only" })
		)[0].state,
		"interrupted",
	);
	// Kill the actual runtime during a held source request, then reopen its local DB.
	const killedId = await meeting(municipalityId, "Interrupted source", {
		sourceUrl: `${source}/slow`,
	});
	const running = t.worker.scheduled().catch(() => undefined);
	for (let i = 0; i < 100 && !t.slow.started; i++) await pause(10);
	assert(t.slow.started);
	const claim = await t.worker.db
		.prepare(
			"SELECT id,lease_until,started_at,error FROM jobs WHERE state='running'",
		)
		.first();
	assert(claim.lease_until - claim.started_at >= 20 * 60_000);
	assert.match(claim.error, /interruption/);
	assert.equal(
		(
			await request("/api/rpc", {
				method: "POST",
				data: {
					path: "functions/jobs/operations:retry",
					args: {
						jobId: claim.id,
						externalEffectsChecked: true,
						reconciliation: "Attempt is still running; must not replay",
					},
				},
			})
		).status,
		409,
	);
	await t.worker.close();
	t.slow.release();
	await running;
	t.worker = await localWorker({
		state,
		bindings,
		outbound,
		initialize: false,
	});
	await sql("UPDATE jobs SET lease_until=0 WHERE id=?", claim.id);
	const slowHits = network.filter((item) => item.path === "/slow").length;
	await t.worker.scheduled();
	assert.equal(
		network.filter((item) => item.path === "/slow").length,
		slowHits,
	);
	const interrupted = await t.worker.db
		.prepare("SELECT state,error FROM jobs WHERE id=?")
		.bind(claim.id)
		.first();
	assert.equal(interrupted.state, "interrupted");
	assert.match(interrupted.error, /reconcile external effects/);
	await sql(
		"UPDATE app_records SET body=json_set(body,'$.sourceUrl',?) WHERE id=?",
		`${source}/redirect-public`,
		killedId,
	);
	await rpc("functions/jobs/operations:retry", {
		jobId: claim.id,
		externalEffectsChecked: true,
		reconciliation:
			"Local source fetch was interrupted; no paid request was made",
	});
	await drain();
	assert((await row(killedId)).rawContent.includes("public park proposal"));
	pass(
		"actual Worker kill preserves a visible claim; expiry never re-executes it, active retries are denied, and reconciled recovery completes without duplicate source calls",
	);
}
