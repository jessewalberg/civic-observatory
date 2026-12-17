import { renderToStaticMarkup } from "react-dom/server";
import { NotFoundPage, SiteChrome } from "@/components/plain-page";
import { SITE_NAME } from "@/lib/site";
import { commitSha } from "@/server/release";
import appCss from "@/styles.css?url";

let cachedHtml: string | undefined;

function notFoundHtml(): string {
	cachedHtml ??= `<!DOCTYPE html>${renderToStaticMarkup(
		<html lang="en">
			<head>
				<meta charSet="utf-8" />
				<meta name="viewport" content="width=device-width, initial-scale=1" />
				<title>{`Page not found | ${SITE_NAME}`}</title>
				<meta name="robots" content="noindex" />
				<meta name="commit" content={commitSha} />
				<meta
					name="theme-color"
					content="#fbfaf5"
					media="(prefers-color-scheme: light)"
				/>
				<meta
					name="theme-color"
					content="#15140f"
					media="(prefers-color-scheme: dark)"
				/>
				<link rel="stylesheet" href={appCss} />
				<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
			</head>
			<body>
				<SiteChrome>
					<NotFoundPage />
				</SiteChrome>
			</body>
		</html>,
	)}`;
	return cachedHtml;
}

/** The docket's 404 page without touching D1 (used by request middleware). */
export function notFoundResponse(request: Request): Response {
	return new Response(request.method === "HEAD" ? null : notFoundHtml(), {
		status: 404,
		headers: {
			"Content-Type": "text/html; charset=utf-8",
		},
	});
}
