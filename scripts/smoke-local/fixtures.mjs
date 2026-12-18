import crypto from "node:crypto";
import path from "node:path";

export const origin = "http://localhost:3100";
export const source = "https://municipal.example.org";
export const sourceText =
	"The town council met on October 1, 2026. Members reviewed the public park proposal and approved the minutes. Residents discussed traffic safety and requested clearer crossings. The council voted to schedule a public hearing and adjourned the meeting.";
export const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export const pass = (text) => console.log(`PASS ${text}`);

export function createFixtures() {
	const state = path.resolve(`.wrangler/e2e-${crypto.randomUUID()}`);
	const email = `smoke-${crypto.randomUUID()}@example.test`;
	const bindings = {
		APP_URL: origin,
		BETTER_AUTH_SECRET: crypto.randomBytes(40).toString("hex"),
		STRIPE_SECRET_KEY: "sk_test_local_signature_verification_only",
		STRIPE_WEBHOOK_SECRET: crypto.randomBytes(32).toString("hex"),
		OUTBOUND_ENABLED: "false",
		SCHEDULED_ENABLED: "true",
		DEPLOYMENT_STAGE: "staging",
		STAGING_MAIL_TO: email,
		EMAIL_API_TOKEN: crypto.randomBytes(32).toString("hex"),
		EMAIL_ACCOUNT_ID: "local_fixture_account",
		EMAIL_FROM_ADDRESS: "staging-sender@example.test",
	};
	return { state, email, bindings };
}

export function pdf(text) {
	const objects = [
		"<< /Type /Catalog /Pages 2 0 R >>",
		"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
		"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
		"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
	];
	const content = `BT /F1 10 Tf 30 750 Td (${text}) Tj ET`;
	objects.push(
		`<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`,
	);
	let out = "%PDF-1.4\n";
	const offsets = [0];
	for (let i = 0; i < objects.length; i++) {
		offsets.push(Buffer.byteLength(out));
		out += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
	}
	const start = Buffer.byteLength(out);
	out += `xref\n0 6\n0000000000 65535 f \n${offsets
		.slice(1)
		.map((n) => `${String(n).padStart(10, "0")} 00000 n \n`)
		.join("")}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`;
	return out;
}
