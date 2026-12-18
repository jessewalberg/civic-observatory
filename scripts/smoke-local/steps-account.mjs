import assert from "node:assert/strict";
import crypto from "node:crypto";

export async function mailRecoveryAndVerification(t) {
	const { request, pass, mail, email, origin } = t;
	// Native recovery + verification use the actual mail request/response contract,
	// intercepted before the network. Never send a real message from this script.
	const reset = await request("/api/auth/request-password-reset", {
		method: "POST",
		data: { email, redirectTo: `${origin}/reset-password` },
	});
	assert.equal(reset.status, 200);
	assert.equal(mail.length, 1);
	const recoveryLink = new URL(
		mail[0].html.match(/href="([^"]+)"/)[1].replaceAll("&amp;", "&"),
	);
	assert.equal(recoveryLink.origin, origin);
	const recovery = await request(recoveryLink.pathname + recoveryLink.search);
	assert.equal(recovery.status, 302);
	const token = new URL(
		recovery.headers.get("location"),
		origin,
	).searchParams.get("token");
	assert(token);
	t.password = crypto.randomBytes(24).toString("hex");
	assert.equal(
		(
			await request("/api/auth/reset-password", {
				method: "POST",
				data: { token, newPassword: t.password },
			})
		).status,
		200,
	);
	assert.equal(
		(
			await request("/api/auth/send-verification-email", {
				method: "POST",
				data: { email, callbackURL: `${origin}/dashboard` },
			})
		).status,
		200,
	);
	assert.equal(mail.length, 2);
	const verificationLink = new URL(
		mail[1].html.match(/href="([^"]+)"/)[1].replaceAll("&amp;", "&"),
	);
	assert.equal(verificationLink.origin, origin);
	assert(
		[200, 302].includes(
			(await request(verificationLink.pathname + verificationLink.search))
				.status,
		),
	);
	assert.equal(
		(
			await t.worker.db
				.prepare("SELECT emailVerified FROM user WHERE email=?")
				.bind(email)
				.first()
		).emailVerified,
		1,
	);
	const otherEmail = `other-${crypto.randomUUID()}@example.test`;
	assert.equal(
		(
			await request("/api/auth/sign-up/email", {
				method: "POST",
				signedIn: false,
				data: {
					email: otherEmail,
					password: crypto.randomBytes(24).toString("hex"),
					name: "Other Resident",
				},
			})
		).status,
		200,
	);
	await request("/api/auth/request-password-reset", {
		method: "POST",
		data: { email: otherEmail, redirectTo: `${origin}/reset-password` },
	});
	assert.equal(mail.length, 2);
	pass(
		"native password recovery and email verification complete through the real mail transport contract; staging rejects delivery to another recipient (fixture only, no mail sent)",
	);
}

export async function signInAgain(t) {
	const { request, rpc, pass, email } = t;
	const { subscriptionId } = t.data;
	await request("/api/auth/sign-out", { method: "POST", data: {} });
	t.cookie = "";
	assert.equal(await (await request("/api/auth/get-session")).json(), null);
	const login = await request("/api/auth/sign-in/email", {
		method: "POST",
		signedIn: false,
		data: { email, password: t.password },
	});
	assert.equal(login.status, 200);
	t.cookie = login.headers
		.getSetCookie()
		.map((item) => item.split(";")[0])
		.join("; ");
	assert.equal(
		(await rpc("functions/subscriptions/queries:listByUser"))[0]._id,
		subscriptionId,
	);
	pass(
		"new recovery password signs into the same persisted account and subscription",
	);
}
