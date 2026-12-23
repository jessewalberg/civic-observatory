import { INDEXNOW_KEY, KEY_PATH } from "../src/lib/indexnow";
import { ORIGIN } from "../src/lib/site";

export interface FakeConfig {
	key: [number, string, Uint8Array | string];
	sitemap: [number, string, Record<string, string>?];
}

export type RefusalEntry = [
	string,
	string[],
	Record<string, string>,
	FakeConfig | null,
	string,
];

interface RefusalInputs {
	site: string;
	api: string;
	fakeOrigin: string;
	sitemap: string;
	firstTown: string;
}

function buildStageRefusals(
	site: string,
	api: string,
	fakeOrigin: string,
	sitemap: string,
): RefusalEntry[] {
	const good = INDEXNOW_KEY;
	const local = { INDEXNOW_SITE: fakeOrigin, INDEXNOW_API: api };
	return [
		[
			"--stage preview with --send",
			["--send", "--stage", "preview"],
			{ INDEXNOW_SITE: site, INDEXNOW_API: api },
			null,
			"Only production may send",
		],
		[
			"APP_ENV=preview with --send",
			["--send"],
			{ INDEXNOW_SITE: site, INDEXNOW_API: api, APP_ENV: "preview" },
			null,
			"Only production may send",
		],
		[
			"ALCHEMY_STAGE=local with --send",
			["--send"],
			{ INDEXNOW_SITE: site, INDEXNOW_API: api, ALCHEMY_STAGE: "local" },
			null,
			"Only production may send",
		],
		[
			"APP_ENV=preview and ALCHEMY_STAGE=production with --send",
			["--send"],
			{
				INDEXNOW_SITE: site,
				INDEXNOW_API: api,
				APP_ENV: "preview",
				ALCHEMY_STAGE: "production",
			},
			null,
			"The stage settings disagree",
		],
		[
			"--stage production and APP_ENV=preview with --send",
			["--send", "--stage", "production"],
			{ INDEXNOW_SITE: site, INDEXNOW_API: api, APP_ENV: "preview" },
			null,
			"The stage settings disagree",
		],
		[
			"combining --send and --dry-run",
			["--send", "--dry-run"],
			{ INDEXNOW_SITE: site, INDEXNOW_API: api },
			null,
			"Cannot combine --send and --dry-run",
		],
		[
			"a preview sitemap carrying X-Robots-Tag: noindex",
			["--send"],
			local,
			{
				key: [200, "text/plain", good],
				sitemap: [200, sitemap, { "X-Robots-Tag": "noindex" }],
			},
			"carries X-Robots-Tag: noindex",
		],
	];
}

function buildHostAndArgRefusals(
	site: string,
	api: string,
	fakeOrigin: string,
	sitemap: string,
): RefusalEntry[] {
	return [
		[
			"a .invalid endpoint",
			["--send"],
			{ INDEXNOW_SITE: site, INDEXNOW_API: "https://api.indexnow.invalid" },
			null,
			"INDEXNOW_API may only be",
		],
		[
			"a preview workers.dev site",
			["--send"],
			{
				INDEXNOW_SITE: "https://civic-docket-preview.example.workers.dev",
				INDEXNOW_API: api,
			},
			null,
			"INDEXNOW_SITE may only be",
		],
		[
			"a local site with the real endpoint",
			["--send"],
			{ INDEXNOW_SITE: fakeOrigin },
			{ key: [200, "text/plain", "0".repeat(32)], sitemap: [200, sitemap] },
			"never sent to the real endpoint",
		],
		[
			"a path not in the sitemap",
			["--send", "/town/nowhere"],
			{ INDEXNOW_SITE: site, INDEXNOW_API: api },
			null,
			"Not in the live sitemap: /town/nowhere",
		],
		[
			"a path with a query",
			["--send", "/?town=example"],
			{ INDEXNOW_SITE: site, INDEXNOW_API: api },
			null,
			"Not a path of this site",
		],
		[
			"an unknown flag",
			["--sned"],
			{ INDEXNOW_SITE: site, INDEXNOW_API: api },
			null,
			"Unknown --sned",
		],
	];
}

function buildKeyRefusals(
	local: Record<string, string>,
	sitemap: string,
): RefusalEntry[] {
	const good = INDEXNOW_KEY;
	return [
		[
			"a wrong key in the key file",
			["--send"],
			local,
			{
				key: [
					200,
					"text/plain",
					good.replace(/.$/, (c) => (c === "0" ? "1" : "0")),
				],
				sitemap: [200, sitemap],
			},
			"with exactly the key",
		],
		[
			"the key with a newline",
			["--send"],
			local,
			{ key: [200, "text/plain", `${good}\n`], sitemap: [200, sitemap] },
			"with exactly the key",
		],
		[
			"a missing key file",
			["--send"],
			local,
			{ key: [404, "text/html", "not found"], sitemap: [200, sitemap] },
			"answers 404",
		],
		[
			"a key file served as HTML",
			["--send"],
			local,
			{ key: [200, "text/html", good], sitemap: [200, sitemap] },
			"with exactly the key",
		],
		[
			"the key after a byte-order mark",
			["--send"],
			local,
			{
				key: [
					200,
					"text/plain",
					Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(good)]),
				],
				sitemap: [200, sitemap],
			},
			"with exactly the key",
		],
		[
			"a key file served as text/plainx",
			["--send"],
			local,
			{ key: [200, "text/plainx", good], sitemap: [200, sitemap] },
			"with exactly the key",
		],
	];
}

function buildSitemapContentRefusals(
	local: Record<string, string>,
	sitemap: string,
	firstTown: string,
): RefusalEntry[] {
	const good = INDEXNOW_KEY;
	const withEntry = (loc: string) =>
		sitemap.replace("</urlset>", `  <url><loc>${loc}</loc></url>\n</urlset>`);
	return [
		[
			"a sitemap that answers 503",
			["--send"],
			local,
			{ key: [200, "text/plain", good], sitemap: [503, ""] },
			"answers 503",
		],
		[
			"a fixed address missing from the sitemap",
			["--send"],
			local,
			{
				key: [200, "text/plain", good],
				sitemap: [200, sitemap.replace(`<loc>${ORIGIN}/method</loc>`, "")],
			},
			"does not begin with the 4 fixed addresses",
		],
		[
			"an address of another host",
			["--send"],
			local,
			{
				key: [200, "text/plain", good],
				sitemap: [200, withEntry("https://elsewhere.invalid/town/example")],
			},
			"not among this site's addresses",
		],
		[
			"a key file path in the sitemap",
			["--send"],
			local,
			{
				key: [200, "text/plain", good],
				sitemap: [200, withEntry(`${ORIGIN}${KEY_PATH}`)],
			},
			"not among this site's addresses",
		],
		[
			"an address listed twice",
			["--send"],
			local,
			{
				key: [200, "text/plain", good],
				sitemap: [200, withEntry(`${ORIGIN}${firstTown}`)],
			},
			`Listed twice in the live sitemap: ${ORIGIN}${firstTown}`,
		],
	];
}

function buildSitemapXmlRefusals(
	local: Record<string, string>,
	sitemap: string,
	firstTown: string,
): RefusalEntry[] {
	const good = INDEXNOW_KEY;
	const withRaw = (entry: string) =>
		sitemap.replace("</urlset>", `  ${entry}\n</urlset>`);
	const NOT_READ = "not written <loc>address</loc>";
	return [
		[
			"an entry written <loc >",
			["--send"],
			local,
			{
				key: [200, "text/plain", good],
				sitemap: [
					200,
					withRaw(
						"<url><loc >https://elsewhere.invalid/town/example</loc></url>",
					),
				],
			},
			NOT_READ,
		],
		[
			"an entry in CDATA",
			["--send"],
			local,
			{
				key: [200, "text/plain", good],
				sitemap: [
					200,
					withRaw(`<url><loc><![CDATA[${ORIGIN}${firstTown}]]></loc></url>`),
				],
			},
			NOT_READ,
		],
		[
			"an entry with a namespace prefix",
			["--send"],
			local,
			{
				key: [200, "text/plain", good],
				sitemap: [
					200,
					withRaw(
						'<url><sm:loc xmlns:sm="http://www.sitemaps.org/schemas/sitemap/0.9">https://elsewhere.invalid/x</sm:loc></url>',
					),
				],
			},
			NOT_READ,
		],
		[
			"a sitemap with a DOCTYPE",
			["--send"],
			local,
			{
				key: [200, "text/plain", good],
				sitemap: [
					200,
					sitemap.replace(
						"<urlset",
						'<!DOCTYPE urlset [<!ENTITY e "x">]>\n<urlset',
					),
				],
			},
			NOT_READ,
		],
	];
}

export function buildRefusals(inputs: RefusalInputs): RefusalEntry[] {
	const local = {
		INDEXNOW_SITE: inputs.fakeOrigin,
		INDEXNOW_API: inputs.api,
	};
	return [
		...buildStageRefusals(
			inputs.site,
			inputs.api,
			inputs.fakeOrigin,
			inputs.sitemap,
		),
		...buildHostAndArgRefusals(
			inputs.site,
			inputs.api,
			inputs.fakeOrigin,
			inputs.sitemap,
		),
		...buildKeyRefusals(local, inputs.sitemap),
		...buildSitemapContentRefusals(local, inputs.sitemap, inputs.firstTown),
		...buildSitemapXmlRefusals(local, inputs.sitemap, inputs.firstTown),
	];
}
