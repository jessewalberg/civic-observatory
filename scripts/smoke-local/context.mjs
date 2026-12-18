import assert from "node:assert/strict";
import crypto from "node:crypto";
import superjson from "superjson";
import {
	createFixtures,
	origin,
	pass,
	pause,
	source,
	sourceText,
} from "./fixtures.mjs";
import { createOutbound } from "./outbound.mjs";

export function createContext() {
	const { state, email, bindings } = createFixtures();
	const t = {
		origin,
		source,
		sourceText,
		pass,
		pause,
		state,
		email,
		bindings,
		network: [],
		mail: [],
		slow: { release: undefined, started: false },
		worker: undefined,
		cookie: "",
		password: crypto.randomBytes(24).toString("hex"),
		data: {},
	};
	return Object.assign(t, { outbound: createOutbound(t) }, createClient(t));
}

function createClient(t) {
	async function request(
		route,
		{ method = "GET", data, signedIn = true, headers = {}, body } = {},
	) {
		return t.worker.fetch(`${origin}${route}`, {
			method,
			headers: {
				Origin: origin,
				...(signedIn && t.cookie ? { Cookie: t.cookie } : {}),
				...(data ? { "Content-Type": "application/json" } : {}),
				...headers,
			},
			body: data ? JSON.stringify(data) : body,
			redirect: "manual",
			signal: AbortSignal.timeout(60_000),
		});
	}
	async function rpc(endpoint, args = {}, signedIn = true) {
		const response = await request("/api/rpc", {
			method: "POST",
			data: { path: endpoint, args },
			signedIn,
		});
		assert.equal(
			response.status,
			200,
			`${endpoint} returned ${response.status}`,
		);
		return superjson.deserialize((await response.json()).result);
	}
	const sql = (text, ...values) =>
		t.worker.db
			.prepare(text)
			.bind(...values)
			.run();
	const row = (id) =>
		t.worker.db
			.prepare("SELECT body FROM app_records WHERE id=?")
			.bind(id)
			.first()
			.then((result) => (result ? JSON.parse(result.body) : null));
	async function drain() {
		for (let i = 0; i < 40; i++) {
			const pending = await t.worker.db
				.prepare(
					"SELECT count(*) AS n FROM jobs WHERE state='pending' AND due_at<=?",
				)
				.bind(Date.now())
				.first();
			if (!pending.n) return;
			await t.worker.scheduled();
		}
		throw new Error("Local job budget exceeded");
	}
	async function meeting(municipalityId, title, extra = {}) {
		return rpc("functions/meetings/mutations:create", {
			municipalityId,
			title,
			meetingType: "city_council",
			meetingDate: Date.UTC(2026, 9, 1),
			...extra,
		});
	}
	async function webhook(event) {
		const body = JSON.stringify(event),
			timestamp = Math.floor(Date.now() / 1000),
			signature = crypto
				.createHmac("sha256", t.bindings.STRIPE_WEBHOOK_SECRET)
				.update(`${timestamp}.${body}`)
				.digest("hex");
		return request("/api/webhooks/stripe", {
			method: "POST",
			signedIn: false,
			headers: {
				"Content-Type": "application/json",
				"stripe-signature": `t=${timestamp},v1=${signature}`,
			},
			body,
		});
	}

	return { request, rpc, sql, row, drain, meeting, webhook };
}
