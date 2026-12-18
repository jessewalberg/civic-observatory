import assert from "node:assert/strict";
import { NetworkResponse } from "../local-worker.mjs";
import { pdf, sourceText } from "./fixtures.mjs";

export function createOutbound(t) {
	// Network-boundary fixtures, not an application localhost bypass. Every real
	// outbound request is intercepted and unlisted hosts fail closed, including AI.
	return async function outbound(request) {
		const url = new URL(request.url);
		t.network.push({ host: url.hostname, path: url.pathname });
		if (url.hostname === "cloudflare-dns.com") {
			const name = url.searchParams.get("name"),
				type = url.searchParams.get("type");
			assert(name?.endsWith(".example.org"), "Unexpected DNS request");
			const data = name === "private.example.org" ? "10.0.0.1" : "8.8.8.8";
			return NetworkResponse.json({
				Status: 0,
				Answer: type === "A" ? [{ type: 1, data }] : [],
			});
		}
		if (
			url.hostname === "api.cloudflare.com" &&
			url.pathname ===
				"/client/v4/accounts/local_fixture_account/email/sending/send"
		) {
			const body = await request.json();
			assert.equal(body.to, t.email);
			assert.equal(body.from.address, t.bindings.EMAIL_FROM_ADDRESS);
			t.mail.push(body);
			return NetworkResponse.json({
				success: true,
				result: {
					message_id: `local-mail-${t.mail.length}`,
					queued: [t.email],
				},
			});
		}
		assert.equal(
			url.hostname,
			"municipal.example.org",
			"A private or unlisted host reached the network boundary",
		);
		if (url.pathname === "/redirect-internal")
			return new NetworkResponse(null, {
				status: 302,
				headers: { Location: "http://127.0.0.1/metadata" },
			});
		if (url.pathname === "/redirect-private-dns")
			return new NetworkResponse(null, {
				status: 307,
				headers: { Location: "https://private.example.org/metadata" },
			});
		if (url.pathname === "/redirect-public")
			return new NetworkResponse(null, {
				status: 302,
				headers: { Location: "/minutes.pdf" },
			});
		if (url.pathname === "/slow") {
			t.slow.started = true;
			await new Promise((resolve) => {
				t.slow.release = resolve;
			});
			return new NetworkResponse(`<main>${sourceText}</main>`, {
				headers: { "Content-Type": "text/html" },
			});
		}
		if (url.pathname === "/minutes.pdf")
			return new NetworkResponse(pdf(sourceText), {
				headers: { "Content-Type": "application/pdf" },
			});
		return new NetworkResponse(
			'<html><main><article class="meeting"><h3><a href="/minutes.pdf">Town Council Meeting Minutes</a></h3><time class="date" datetime="2026-10-01">October 1, 2026</time></article></main></html>',
			{ headers: { "Content-Type": "text/html" } },
		);
	};
}
