import type { Browser, BrowserContext, Page } from "@playwright/test";
import { SITE_NAME } from "../src/lib/site";
import type { BuiltWorker } from "./built-worker";
import type { PagesChecks } from "./check-pages-http";
import { type BundleFile, slug } from "./harness";

function contrastRatio(pair: string[] | undefined) {
	if (!pair) return 21;
	const light = pair.map((color) => {
		const [r, g, b] = (color.match(/[\d.]+/g) ?? []).map((part) => {
			const value = Number(part) / 255;
			return value <= 0.03928
				? value / 12.92
				: ((value + 0.055) / 1.055) ** 2.4;
		}) as [number, number, number];
		return 0.2126 * r + 0.7152 * g + 0.0722 * b;
	}) as [number, number];
	return (Math.max(...light) + 0.05) / (Math.min(...light) + 0.05);
}

async function checkPageInContext(
	context: BrowserContext,
	worker: BuiltWorker,
	host: string,
	path: string,
	width: number,
	colorScheme: "light" | "dark",
	{ must }: PagesChecks,
) {
	const page = await context.newPage();
	const foreign: string[] = [];
	const errors: string[] = [];
	page.on("request", (request) => {
		const url = new URL(request.url());
		if (url.host !== host) foreign.push(url.href);
	});
	page.on("pageerror", (error) => errors.push(error.message));
	page.on("console", (message) => {
		if (
			["error", "warning"].includes(message.type()) &&
			!/status of 4(?:04|10)/.test(message.text())
		)
			errors.push(message.text());
	});
	const response = await page.goto(`${worker.base()}${path}`, {
		waitUntil: "networkidle",
	});
	const found = await page.evaluate(() => {
		const colors = (element: Element) => {
			const style = getComputedStyle(element);
			return [style.color, getComputedStyle(document.body).backgroundColor];
		};
		return {
			title: document.title,
			titleCount: document.querySelectorAll("title").length,
			robots:
				document
					.querySelector('meta[name="robots"]')
					?.getAttribute("content") ?? null,
			wide: document.documentElement.scrollWidth,
			spills: [...document.querySelectorAll("main *")]
				.filter(
					(box) =>
						box.getBoundingClientRect().right >
							document.documentElement.clientWidth + 1 &&
						!box.closest(".unseen"),
				)
				.map((box) => `${box.tagName}.${box.className}`),
			shadows: [...document.querySelectorAll("body *")].filter((box) => {
				const style = getComputedStyle(box);
				return (
					style.boxShadow !== "none" ||
					style.backgroundImage !== "none" ||
					style.borderTopLeftRadius !== "0px"
				);
			}).length,
			images: document.querySelectorAll("img, svg, canvas, video").length,
			text: colors(document.querySelector("main") as Element),
			soft: [...document.querySelectorAll(".note, .when, dt")].map(colors)[0],
			links: [...document.querySelectorAll("main a")].map(colors)[0],
		};
	});
	const least = Math.min(
		contrastRatio(found.text),
		contrastRatio(found.soft),
		contrastRatio(found.links),
	);
	must(
		foreign.length === 0 && errors.length === 0,
		`${path} at ${width}: ${[...foreign, ...errors].join("\n")}`,
	);
	must(
		found.wide <= width && found.spills.length === 0,
		`${path} at ${width} is ${found.wide} wide, spills ${found.spills.join(", ")}`,
	);
	must(
		found.shadows === 0 && found.images === 0,
		`${path} at ${width}: ${found.shadows} boxes with a shadow, gradient or round corner, ${found.images} images`,
	);
	must(least >= 4.5, `${path} ${colorScheme}: contrast ${least.toFixed(2)}`);
	must((await context.cookies()).length === 0, `${path}: a cookie`);
	if (response?.status() === 404)
		must(
			found.titleCount === 1 &&
				found.title === `Page not found | ${SITE_NAME}` &&
				found.robots === "noindex",
			`${path} in Chromium: title="${found.title}" (${found.titleCount}), robots="${found.robots ?? ""}"`,
		);
	await page.close();
}

export async function inChromium(
	browser: Browser,
	worker: BuiltWorker,
	paths: string[],
	checks: PagesChecks,
) {
	const host = new URL(worker.base()).host;
	for (const [width, colorScheme] of [
		[360, "light"],
		[390, "dark"],
		[1200, "light"],
		[1200, "dark"],
	] as const) {
		const context = await browser.newContext({
			viewport: { width, height: 900 },
			colorScheme,
		});
		for (const path of paths)
			await checkPageInContext(
				context,
				worker,
				host,
				path,
				width,
				colorScheme,
				checks,
			);
		checks.expect(
			true,
			`${paths.length} pages at ${width} px, ${colorScheme}: own host only, console silent, nothing wider than the screen, contrast of at least 4.5, no cookie`,
		);
		await context.close();
	}
}

export async function withoutScript(
	browser: Browser,
	worker: BuiltWorker,
	bundle: BundleFile,
	paths: Record<string, string>,
	{ expect, must }: PagesChecks,
) {
	await worker.sql("UPDATE settings SET signup_open = 1");
	const context = await browser.newContext({ javaScriptEnabled: false });
	try {
		const page = await context.newPage();
		await page.goto(worker.base());
		const total = bundle.items.length;
		const shown = await page.locator(".entry").count();
		must(shown === Math.min(25, total), `${shown} items without a script`);
		const decisions = bundle.items.filter(({ kind }) => kind === "decision");
		const town = decisions[0]?.town as string;
		const wanted = decisions.filter((item) => item.town === town).length;
		await page.selectOption('select[name="town"]', slug(town));
		await page.selectOption('select[name="kind"]', "decision");
		await page.locator('.filters button[type="submit"]').click();
		must(
			(await page.locator("#docket h2").innerText()).includes(
				`${town}, decision`,
			) &&
				(await page.locator(".entry").count()) === Math.min(25, wanted) &&
				(await page.locator('select[name="town"]').inputValue()) === slug(town),
			`the filters without a script: ${await page.locator("#docket h2").innerText()}`,
		);
		await page.goto(worker.base());
		await page.locator('a[rel="next"]').click();
		must(
			(await page.locator(".pages").innerText()).includes("Page 2 of"),
			"Older",
		);
		await page.locator('a[rel="prev"]').click();
		must(
			(await page.locator(".pages").innerText()).includes("Page 1 of"),
			"Newer",
		);
		await page.locator(".entry h3 a").first().click();
		must(
			(await page.locator("blockquote").innerText()).length > 0 &&
				(await page.locator("h1").count()) === 1,
			"an item without a script",
		);
		for (const from of [paths.town as string, paths.item as string]) {
			await page.goto(`${worker.base()}${from}`);
			await page.locator('a[href="/#sign-up"]').first().click();
			const url = new URL(page.url());
			must(
				url.pathname === "/" &&
					url.hash === "#sign-up" &&
					(await page.locator("#sign-up form").count()) === 1,
				`${from} without a script: sign-up link lands on /#sign-up`,
			);
		}
		expect(
			true,
			"the list, its filters, its pages, an item and the town/item sign-up links work without a script",
		);
	} finally {
		await context.close();
		await worker.sql("UPDATE settings SET signup_open = 0");
	}
}

async function checkKeyboardSignupForm(page: Page, { must }: PagesChecks) {
	await page.locator('form[data-ready="true"]').waitFor();
	await page.locator('input[name="email"]').focus();
	await page.keyboard.type("keyboard@example.com");
	await page.keyboard.press("Tab");
	await page.keyboard.type("Resident");
	await page.keyboard.press("Tab");
	await page.keyboard.press("Space");
	const submit = page.getByRole("button", { name: "Sign up", exact: true });
	await submit.scrollIntoViewIfNeeded();
	await submit.press("Enter");
	const remove = page.getByRole("button", { name: "Remove my address" });
	await remove.waitFor();
	const status = page.getByRole("status");
	must(
		(await status.innerText()) === "Signed up.",
		"a screen reader is told that the sign-up went through",
	);
	const heading = page.locator(".sign-up h2");
	const intent = page.getByRole("button", { name: /^Tell me when paid/ });
	const email = page.locator('input[name="email"]');
	const inView = (element: Element) => {
		const { top, bottom, height } = element.getBoundingClientRect();
		return top >= 0 && bottom <= window.innerHeight && height > 0;
	};
	const focused = (element: Element) => element === document.activeElement;
	must(
		(await heading.evaluate(inView)) &&
			(await intent.evaluate(inView)) &&
			(await remove.evaluate(inView)) &&
			(await status.evaluate(inView)),
		"the signed-up heading, both actions and confirmation are in view",
	);
	must(
		(await heading.evaluate(focused)) &&
			(await status.getAttribute("aria-live")) === "off",
		"the signed-up heading has focus without a second live announcement",
	);
	await page.keyboard.press("Tab");
	must(await intent.evaluate(focused), "Tab reaches paid intent");
	await page.keyboard.press("Tab");
	must(await remove.evaluate(focused), "Tab reaches removal");
	await page.keyboard.press("Enter");
	await page.getByText("Done.").waitFor();
	must(
		(await heading.evaluate(focused)) &&
			(await heading.evaluate(inView)) &&
			(await status.evaluate(inView)),
		"removal focuses the restored heading and shows the confirmation",
	);
	const resultId = await status.getAttribute("id");
	must(
		(await status.getAttribute("aria-live")) === "off" &&
			!!resultId &&
			(await heading.getAttribute("aria-describedby")) === resultId,
		"the removal message describes the heading without a second live announcement",
	);
	await page.keyboard.press("Tab");
	must(await email.evaluate(focused), "Tab returns to the email field");
}

export async function keyboard(
	browser: Browser,
	worker: BuiltWorker,
	paths: Record<string, string>,
	checks: PagesChecks,
) {
	const { expect, must } = checks;
	await worker.sql("UPDATE settings SET signup_open = 1");
	const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
	await page.goto(worker.base(), { waitUntil: "networkidle" });
	await page.keyboard.press("Tab");
	must(
		(await page.evaluate(() => document.activeElement?.textContent)) ===
			"Skip to content",
		"the first stop is the skip link",
	);
	await page.keyboard.press("Enter");
	await page.keyboard.press("Tab");
	must(
		await page.evaluate(() => document.activeElement?.closest("main") !== null),
		"the skip link goes to the content",
	);
	must(
		(await page.locator(".entry").count()) > 0,
		"the page is whole after a jump inside it",
	);
	const problems = await page.evaluate(() => {
		const found: string[] = [];
		for (const field of document.querySelectorAll("input, select")) {
			const { labels, name } = field as HTMLInputElement;
			if (!labels?.length) found.push(`no label: ${name}`);
		}
		let level = 1;
		for (const heading of document.querySelectorAll("h1, h2, h3, h4")) {
			const next = Number(heading.tagName[1]);
			if (next > level + 1) found.push(`${heading.tagName} after H${level}`);
			level = next;
		}
		for (const region of document.querySelectorAll("[aria-labelledby]"))
			if (
				!document.getElementById(region.getAttribute("aria-labelledby") ?? "")
			)
				found.push("a label that is not there");
		const ids = [...document.querySelectorAll("[id]")].map(({ id }) => id);
		if (new Set(ids).size !== ids.length) found.push("an id twice");
		for (const target of document.querySelectorAll(
			"button, select, input:not([type=checkbox]):not([name=company])",
		))
			if (target.getBoundingClientRect().height < 24)
				found.push(`small target: ${target.textContent}`);
		return found;
	});
	must(problems.length === 0, `the front page: ${problems.join("; ")}`);
	await checkKeyboardSignupForm(page, checks);
	for (const from of [paths.town as string, paths.item as string]) {
		await page.goto(`${worker.base()}${from}`, { waitUntil: "networkidle" });
		await page.locator('a[href="/#sign-up"]').first().click();
		await page.locator('#sign-up form[data-ready="true"]').waitFor();
		const url = new URL(page.url());
		must(
			url.pathname === "/" && url.hash === "#sign-up",
			`${from} with JS: sign-up link lands on /#sign-up`,
		);
	}
	await page.close();
	await worker.sql("UPDATE settings SET signup_open = 0");
	expect(
		true,
		"the keyboard reaches the content and the sign-up, fields have labels, headings have an order, a status is announced, and town/item sign-up links land on #sign-up",
	);
}

export async function withdrawnWhileKept(
	browser: Browser,
	worker: BuiltWorker,
	bundle: BundleFile,
	{ expect, must }: PagesChecks,
) {
	const id = bundle.items.at(-1)?.id as string;
	const page = await browser.newPage();
	const first = await page.goto(`${worker.base()}/item/${id}`);
	must(first?.status() === 200, `/item/${id} answers ${first?.status()}`);
	await page.locator(".masthead a[href='/method']").click();
	await worker.sql(
		"INSERT INTO withdrawn_items (id, town, board, meeting_date, withdrawn_at) SELECT id, 'A town', board, meeting_date, '2026-05-03T12:00:00Z' FROM items WHERE id = ?1",
		id,
	);
	await worker.sql("DELETE FROM items WHERE id = ?1", id);
	const answer = page.waitForResponse((response) =>
		response.url().endsWith(`/item/${id}`),
	);
	await page.evaluate((path) => {
		const link = document.createElement("a");
		link.href = path;
		document.body.appendChild(link);
		link.click();
	}, `/item/${id}`);
	const again = await answer;
	await page
		.getByRole("heading", { name: "This item was withdrawn" })
		.waitFor();
	expect(
		again.status() === 410,
		"a browser that had an item's page learns by a link to it that it was withdrawn",
	);
	await page.close();
}
