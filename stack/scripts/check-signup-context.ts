import { createHash, createHmac, randomBytes } from "node:crypto";
import type { Browser, Page } from "@playwright/test";
import { SIGNUP } from "../src/lib/limits";
import type { BuiltWorker } from "./built-worker";

export const KEY = randomBytes(32).toString("hex");
export const STAGE = { APP_ENV: "preview", SIGNUP_CLIENT_KEY: KEY };
export const INTENT = "Tell me when paid instant alerts launch, $29 a month";
export const HOUR = SIGNUP.windowMs;
export const MARK = "seen-by-the-check@example.com";

export const sha256 = (text: string) =>
	createHash("sha256").update(text).digest("hex");
export const hmac = (caller: string) =>
	createHmac("sha256", KEY)
		.update(`docket-signup-client:v1:${caller}`)
		.digest("hex");

export interface Call {
	path: string;
	body: string;
}

export interface SignupChecks {
	expect: (condition: boolean, message: string) => void;
	must: (condition: boolean, message: string) => void;
}

export const tokenIn = (text: string) => text.match(/[0-9a-f]{64}/)?.[0] ?? "";
export const withToken = (call: Call | undefined, token: string) =>
	(call?.body ?? "").replace(/[0-9a-f]{64}/, token);

export function createSignupContext(
	worker: BuiltWorker,
	browser: Browser,
	checks: SignupChecks,
) {
	const secrets = new Set<string>();
	const calls: Record<"signup" | "intent" | "remove", Call | undefined> = {
		signup: undefined,
		intent: undefined,
		remove: undefined,
	};

	const send = async (
		call: Call | undefined,
		body: string,
		address: string,
		headers: Record<string, string> = {},
	) => {
		if (!call) throw new Error("the page never made this call");
		secrets.add(address);
		const response = await worker.send(call.path, {
			method: "POST",
			headers: {
				"CF-Connecting-IP": address,
				"content-type": "application/json",
				"x-tsr-serverfn": "true",
				accept: "application/json",
				origin: worker.base(),
				"sec-fetch-site": "same-origin",
				...headers,
			},
			body,
		});
		return {
			status: response.status,
			headers: response.headers,
			text: await response.text(),
		};
	};

	const signUp = (
		email: string,
		address: string,
		change: (body: string) => string = (body) => body,
	) => {
		secrets.add(email);
		return send(
			calls.signup,
			change((calls.signup?.body ?? "").replace(MARK, email)),
			address,
		);
	};

	const counts = async () => {
		const [row] = await worker.sql(
			`SELECT (SELECT count(*) FROM signups) AS signups,
				(SELECT count(paid_intent_at) FROM signups) AS intents, (SELECT count(*) FROM signup_attempts) AS attempts`,
		);
		return row as Record<"signups" | "intents" | "attempts", number>;
	};

	const clear = async () => {
		for (const table of ["signups", "signup_attempts"])
			await worker.sql(`DELETE FROM ${table}`);
	};

	const open = (value: 0 | 1) =>
		worker.sql("UPDATE settings SET signup_open = ?1", value);

	const fill = async (page: Page, email: string) => {
		secrets.add(email);
		await page.locator('form[data-ready="true"]').waitFor();
		await page.fill('input[name="email"]', email);
		await page.selectOption('select[name="role"]', "builder_developer");
		await page.locator('input[name="towns"]').first().check();
	};

	return {
		app: () => worker,
		browser,
		secrets,
		calls,
		send,
		signUp,
		counts,
		clear,
		open,
		fill,
		expect: checks.expect,
		must: checks.must,
	};
}

export type SignupCtx = ReturnType<typeof createSignupContext>;
