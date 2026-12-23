import type { Page } from "@playwright/test";
import { TOKEN_KEY } from "../src/lib/site";
import {
	hmac,
	INTENT,
	MARK,
	type SignupCtx,
	sha256,
} from "./check-signup-context";
import { read, slug } from "./harness";

export async function closed(ctx: SignupCtx) {
	const page = await read(ctx.app(), "/");
	ctx.expect(
		page.main.includes("Sign-up is not open yet.") &&
			!page.html.includes('name="email"'),
		"as released, sign-up is closed and the page has no form",
	);
}

async function browserMainFlow(ctx: SignupCtx, towns: string[]) {
	const context = await ctx.browser.newContext();
	const page = await context.newPage();
	page.on("request", (request) => {
		const body = request.postData() ?? "";
		if (request.method() !== "POST") return;
		const call = { path: new URL(request.url()).pathname, body };
		if (body.includes(MARK)) ctx.calls.signup ??= call;
		else if (/[0-9a-f]{64}/.test(body)) {
			if (!ctx.calls.intent) ctx.calls.intent = call;
			else if (call.path !== ctx.calls.intent.path) ctx.calls.remove ??= call;
		}
	});
	await page.goto(ctx.app().base());
	await ctx.fill(page, MARK);
	await page.locator('input[name="towns"]').first().uncheck();
	await page.click('button[type="submit"]:has-text("Sign up")');
	ctx.expect(
		(await page.getByRole("status").innerText()) ===
			"Choose at least one town." && (await ctx.counts()).attempts === 0,
		"without a town the page asks for one, and sends nothing",
	);
	await page.locator('input[name="towns"]').first().check();
	await page.click('button[type="submit"]:has-text("Sign up")');
	await page.getByRole("button", { name: INTENT }).waitFor();
	const panel = await page.locator(".sign-up").innerText();
	ctx.expect(
		panel.includes("No email is sent now.") && !panel.includes("@"),
		"after signing up the page says that no email is sent now",
	);
	const [row] = await ctx.app().sql("SELECT email, role, towns FROM signups");
	ctx.expect(
		row?.email === MARK &&
			row.role === "builder_developer" &&
			row.towns ===
				JSON.stringify([
					slug([...towns].sort((a, b) => (a < b ? -1 : 1))[0] as string),
				]),
		"the sign-up stores the email, the role and the towns",
	);
	const token = await page.evaluate(
		(key) =>
			localStorage.getItem(
				Object.keys(localStorage).find((k) => k.startsWith(`${key}:`)) ?? key,
			),
		TOKEN_KEY,
	);
	const [stored] = await ctx.app().sql("SELECT token_hash FROM signups");
	ctx.expect(
		/^[0-9a-f]{64}$/.test(token ?? "") &&
			stored?.token_hash === sha256(token ?? ""),
		"the browser keeps the token, and D1 only its hash",
	);
	const [attempt] = await ctx.app().sql("SELECT client FROM signup_attempts");
	ctx.expect(
		attempt?.client === hmac("127.0.0.1") ||
			attempt?.client === hmac("unknown"),
		"the attempt holds the keyed hash of the caller",
	);
	await page.getByRole("button", { name: INTENT }).click();
	await page.getByText("Noted.").waitFor();
	await page.getByRole("button", { name: INTENT }).click();
	await page.getByText("Noted.").waitFor();
	ctx.expect(
		(await ctx.counts()).intents === 1,
		"the paid intent, pressed twice, is one",
	);
	ctx.must(
		(await ctx.signUp(MARK, "192.0.2.99")).status === 200 &&
			(await ctx.counts()).signups === 2,
		"another submission of the same address is a row of its own",
	);
	return { context, page, token: token ?? "" };
}

async function browserRemovalAndStorage(ctx: SignupCtx, towns: string[]) {
	const { context, page, token } = await browserMainFlow(ctx, towns);
	await page.reload();
	await page.getByRole("button", { name: INTENT }).waitFor();
	ctx.expect(true, "after a reload the browser still knows that it signed up");
	await ctx.open(0);
	await page.reload();
	await page.getByRole("button", { name: "Remove my address" }).waitFor();
	ctx.expect(
		true,
		"with sign-up closed again, the address can still be removed",
	);
	await page.getByRole("button", { name: "Remove my address" }).click();
	await page.getByText("Done.").waitFor();
	const left = await ctx.counts();
	ctx.expect(
		left.signups === 1 &&
			left.intents === 0 &&
			(
				await ctx
					.app()
					.sql("SELECT 1 FROM signups WHERE token_hash = ?1", sha256(token))
			).length === 0 &&
			(await page.evaluate(
				(key) =>
					Object.keys(localStorage).some(
						(k) => k === key || k.startsWith(`${key}:`),
					),
				TOKEN_KEY,
			)) === false,
		"Remove my address deletes the sign-up this browser made, its intent and the browser's token, and nothing else",
	);
	await ctx.clear();
	await ctx.open(1);
	await page.reload();
	await page.locator('form[data-ready="true"]').waitFor();
	ctx.expect((await context.cookies()).length === 0, "no cookie was ever set");
	await page.evaluate(
		([key, value]) => localStorage.setItem(key as string, value as string),
		[TOKEN_KEY, "0".repeat(64)],
	);
	await page.reload();
	await page.getByRole("button", { name: INTENT }).click();
	await page.getByText("no longer stored").waitFor();
	await page.locator('form[data-ready="true"]').waitFor();
	ctx.expect(
		true,
		"a browser whose sign-up is gone is told so and gets the form again",
	);
	await context.close();
}

export async function inTheBrowser(ctx: SignupCtx, towns: string[]) {
	await browserRemovalAndStorage(ctx, towns);
	const strict = await ctx.browser.newContext();
	await strict.addInitScript(() => {
		Object.defineProperty(window, "localStorage", {
			get() {
				throw new Error("refused");
			},
		});
	});
	const strictPage = await strict.newPage();
	await strictPage.goto(ctx.app().base());
	await ctx.fill(strictPage, "no-storage@example.com");
	await strictPage.click('button[type="submit"]:has-text("Sign up")');
	await strictPage.getByRole("button", { name: "Remove my address" }).click();
	await strictPage.getByText("Done.").waitFor();
	ctx.expect(
		(await ctx.counts()).signups === 0,
		"a browser that refuses storage can sign up and remove",
	);
	await strict.close();

	const plain = await ctx.browser.newContext({ javaScriptEnabled: false });
	const plainPage = await plain.newPage();
	await plainPage.goto(ctx.app().base());
	ctx.expect(
		(await plainPage
			.locator('.sign-up form[method="post"] button[type="submit"]')
			.isDisabled()) && (await plainPage.locator("noscript p").isVisible()),
		"without a script the form cannot be sent, and says why",
	);
	await plain.close();
	await ctx.clear();
}

async function twoTabsSimultaneous(ctx: SignupCtx) {
	for (const reverse of [false, true]) {
		const context = await ctx.browser.newContext();
		const a = await context.newPage();
		const b = await context.newPage();
		const emails = ["tab-a@example.com", "tab-b@example.com"] as const;
		await Promise.all([a.goto(ctx.app().base()), b.goto(ctx.app().base())]);
		await Promise.all([ctx.fill(a, emails[0]), ctx.fill(b, emails[1])]);
		const submit = (page: Page) =>
			page.locator(".sign-up button[type=submit]").click();
		const remove = (page: Page) =>
			page.getByRole("button", { name: "Remove my address" });
		const pending = b.waitForRequest((r) => r.method() === "POST");
		await b.route(
			"**/_fn/**",
			async (route) => {
				await a.getByText("Signed up.", { exact: true }).waitFor();
				await route.continue();
			},
			{ times: 1 },
		);
		await submit(b);
		await pending;
		await submit(a);
		await b.getByText("Signed up.", { exact: true }).waitFor();
		ctx.must(
			(await ctx.counts()).signups === 2,
			"two open tabs each submitted",
		);
		const [first, second] = reverse ? [b, a] : [a, b];
		await remove(first).click();
		await first.getByText("Done.").waitFor();
		await second.reload();
		await remove(second)
			.or(second.locator('form[data-ready="true"]'))
			.waitFor();
		const rows = await ctx.app().sql("SELECT email FROM signups");
		ctx.expect(
			rows.length === 1 &&
				rows[0]?.email === emails[reverse ? 0 : 1] &&
				(await remove(second).isVisible()),
			`removing tab ${reverse ? "B" : "A"} leaves the other sign-up removable after reload`,
		);
		await remove(second).click();
		await second.getByText("Done.").waitFor();
		await first.locator('form[data-ready="true"]').waitFor();
		const firstStatus = (
			await first.locator(".sign-up output.said").allInnerTexts()
		)
			.join(" ")
			.trim();
		ctx.expect(
			(await ctx.counts()).signups === 0 && firstStatus === "",
			`both tabs' rows are gone and the other tab cleared its old status (got "${firstStatus}")`,
		);
		await context.close();
		await ctx.clear();
	}
}

async function twoTabsStatusSync(ctx: SignupCtx) {
	const context = await ctx.browser.newContext();
	const a = await context.newPage();
	const b = await context.newPage();
	const remove = (page: Page) =>
		page.getByRole("button", { name: "Remove my address" });
	const statusText = async (page: Page) =>
		(await page.locator(".sign-up output.said").allInnerTexts())
			.join(" ")
			.trim();

	await Promise.all([a.goto(ctx.app().base()), b.goto(ctx.app().base())]);
	await ctx.fill(a, "stale-one@example.com");
	await a.locator(".sign-up button[type=submit]").click();
	await a.getByText("Signed up.", { exact: true }).waitFor();
	await b.getByRole("button", { name: "Remove my address" }).waitFor();
	await a.locator('.masthead a[href="/method"]').focus();
	await remove(b).click();
	await b.getByText("Done.").waitFor();
	await a.locator('form[data-ready="true"]').waitFor();
	const aStatusAfterBRemoves = await statusText(a);
	const aKeptFocus = await a
		.locator('.masthead a[href="/method"]')
		.evaluate((el) => el === document.activeElement);
	const aDescribedBy = await a
		.locator(".sign-up h2")
		.getAttribute("aria-describedby");
	ctx.expect(
		aStatusAfterBRemoves === "" && aDescribedBy === null && aKeptFocus,
		`removing from another tab clears stale status without stealing focus (status="${aStatusAfterBRemoves}", describedby=${String(aDescribedBy)}, keptFocus=${aKeptFocus})`,
	);

	await ctx.fill(a, "stale-again@example.com");
	await a.locator(".sign-up button[type=submit]").click();
	await a.getByText("Signed up.", { exact: true }).waitFor();
	await remove(b).waitFor();
	const bStatusAfterASignsUp = await statusText(b);
	ctx.expect(
		bStatusAfterASignsUp === "",
		`signing up in another tab clears a prior removal message (status="${bStatusAfterASignsUp}")`,
	);
	await remove(a).click();
	await a.locator('form[data-ready="true"]').waitFor();
	await b.locator('form[data-ready="true"]').waitFor();
	await ctx.clear();

	await Promise.all([
		ctx.fill(a, "stale-a@example.com"),
		ctx.fill(b, "stale-b@example.com"),
	]);
	const pending = b.waitForRequest((r) => r.method() === "POST");
	await b.route(
		"**/_fn/**",
		async (route) => {
			await a.getByText("Signed up.", { exact: true }).waitFor();
			await route.continue();
		},
		{ times: 1 },
	);
	await b.locator(".sign-up button[type=submit]").click();
	await pending;
	await a.locator(".sign-up button[type=submit]").click();
	await b.getByText("Signed up.", { exact: true }).waitFor();
	await remove(a).click();
	await a.getByText("Done.").waitFor();
	const bWhileStillSignedUp = await statusText(b);
	ctx.must(
		(await remove(b).isVisible()) && bWhileStillSignedUp === "Signed up.",
		`removing A's token leaves B's own sign-up and status intact (status="${bWhileStillSignedUp}")`,
	);
	await remove(a).click();
	await a.locator('form[data-ready="true"]').waitFor();
	await b.locator('form[data-ready="true"]').waitFor();
	const bAfterBothRemoved = await statusText(b);
	ctx.expect(
		bAfterBothRemoved === "" && (await ctx.counts()).signups === 0,
		`removing the remaining token from another tab clears stale "Signed up." in the other tab (status="${bAfterBothRemoved}")`,
	);
	await context.close();
	await ctx.clear();
}

export async function twoTabs(ctx: SignupCtx) {
	await twoTabsSimultaneous(ctx);
	await twoTabsStatusSync(ctx);
}
