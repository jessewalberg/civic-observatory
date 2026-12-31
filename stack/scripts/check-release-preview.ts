import { readFileSync } from "node:fs";
import { OLD_FUNCTIONS } from "../src/lib/site";
import type { BuiltWorker } from "./built-worker";
import {
	ACCESS_COOKIE,
	at,
	type Breaks,
	type Case,
	fromWorker,
	header,
	listen,
	root,
} from "./check-release-harness";
import { CALL, OLD_CALL } from "./check-release-red-a";

function buildPreviewRed(
	behindAccess: (breaks: Breaks, open?: boolean) => () => Promise<string>,
	same: Breaks,
	token: Record<string, string>,
): [string, string, () => Promise<string>, Record<string, string>?][] {
	return [
		[
			"anyone may read it",
			"answered 200 to a request without",
			behindAccess(same, true),
		],
		[
			"Access does not take the token",
			"never answered",
			behindAccess(same),
			{ ...token, CF_ACCESS_CLIENT_SECRET: "another" },
		],
		[
			"there is no token",
			"Set CF_ACCESS_CLIENT_ID and CF_ACCESS_CLIENT_SECRET",
			behindAccess(same),
			{},
		],
		[
			"a page may be indexed",
			"/: x-robots-tag is missing",
			behindAccess(at("/", header("x-robots-tag"))),
		],
		[
			"robots.txt is the public policy",
			"/robots.txt is not the closed policy",
			behindAccess(
				at("/robots.txt", () => ({
					body: readFileSync(`${root}public/robots.txt`, "utf8"),
				})),
			),
		],
		[
			"the limit is not bound",
			"a call: the limit (60 a minute) is not bound",
			behindAccess(at(CALL, header("ratelimit-policy"))),
		],
		[
			"the old function path's 404 has no policy",
			`${OLD_FUNCTIONS}/x: content-security-policy is missing`,
			behindAccess(at(OLD_CALL, header("content-security-policy"))),
		],
		[
			"the old function path's 404 is another commit's",
			`${OLD_FUNCTIONS}/x: x-commit-sha is another commit`,
			behindAccess(at(OLD_CALL, header("x-commit-sha", "7".repeat(40)))),
		],
		[
			"a page sets a cookie beside Access's",
			"/method: sets a cookie",
			behindAccess(at("/method", header("set-cookie", "a=b; Path=/"))),
		],
		[
			"a 404 sets a cookie beside Access's",
			"/no-such-page: sets a cookie",
			behindAccess(at("/no-such-page", header("set-cookie", "a=b"))),
		],
		[
			"robots.txt sets a cookie beside Access's",
			"/robots.txt: sets a cookie",
			behindAccess(at("/robots.txt", header("set-cookie", "a=b"))),
		],
		[
			"a static file sets a cookie beside Access's",
			"/favicon.svg: sets a cookie",
			behindAccess(at("/favicon.svg", header("set-cookie", "a=b"))),
		],
		[
			"a cookie's name begins like Access's",
			"/method: sets a cookie",
			behindAccess(
				at("/method", header("set-cookie", "CF_AuthorizationMore=b")),
			),
		],
		[
			"a cookie's value names Access's",
			"/method: sets a cookie",
			behindAccess(at("/method", header("set-cookie", "a=CF_Authorization=b"))),
		],
		[
			"another cookie of Cloudflare's is set",
			"/method: sets a cookie",
			behindAccess(at("/method", header("set-cookie", "CF_AppSession=b"))),
		],
	];
}

export function previewCases(worker: () => BuiltWorker): Case[] {
	const token = {
		CF_ACCESS_CLIENT_ID: "rehearsal.access",
		CF_ACCESS_CLIENT_SECRET: "rehearsal-access-secret",
	};
	const same: Breaks = (_, reply) => reply;
	const behindAccess =
		(breaks: Breaks, open = false) =>
		() =>
			listen(async (asked) =>
				open ||
				(asked.headers["cf-access-client-id"] === token.CF_ACCESS_CLIENT_ID &&
					asked.headers["cf-access-client-secret"] ===
						token.CF_ACCESS_CLIENT_SECRET)
					? {
							...breaks(
								asked.path,
								await fromWorker(worker(), asked),
								asked.method,
							),
							cookies: [ACCESS_COOKIE],
						}
					: {
							status: 302,
							headers: {
								Location:
									"https://rehearsal.cloudflareaccess.com/cdn-cgi/access/login/x",
							},
							body: "",
						},
			);
	const red = buildPreviewRed(behindAccess, same, token);
	return [
		{
			name: "check-production preview: passes on the Worker as Alchemy builds it, bound as preview and behind Access, which sets its cookie on every answer",
			mode: "preview",
			where: "",
			url: behindAccess(same),
			env: token,
			says: "nobody without the token gets in; no cookie but Access's own",
			passes: true,
		},
		...red.map(
			([name, says, url, env = token]): Case => ({
				name: `check-production preview fails when ${name}`,
				mode: "preview",
				where: "",
				url,
				env,
				says,
			}),
		),
	];
}
