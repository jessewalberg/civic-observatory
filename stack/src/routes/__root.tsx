import { createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { NotFoundPage, SiteChrome } from "@/components/plain-page";
import { plainHead, SITE_NAME } from "@/lib/site";
import { commitSha } from "@/server/release";
import appCss from "@/styles.css?url";

export const Route = createRootRoute({
	head: ({ matches }) => {
		const missing = matches.some(
			(one) => one._notFound || one.status === "notFound",
		);
		const failed = !missing && matches.some((one) => one.status === "error");
		const titleMeta = missing
			? plainHead("Page not found").meta
			: failed
				? plainHead("This page could not be loaded").meta
				: [{ title: SITE_NAME }];
		return {
			meta: [
				{ charSet: "utf-8" },
				{ name: "viewport", content: "width=device-width, initial-scale=1" },
				...titleMeta,
				// The release this page was made by: the same commit as x-commit-sha.
				{ name: "commit", content: commitSha },
				{
					name: "theme-color",
					content: "#fbfaf5",
					media: "(prefers-color-scheme: light)",
				},
				{
					name: "theme-color",
					content: "#15140f",
					media: "(prefers-color-scheme: dark)",
				},
			],
			links: [
				{ rel: "stylesheet", href: appCss },
				{ rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
			],
		};
	},
	notFoundComponent: NotFoundPage,
	shellComponent: RootDocument,
});

function RootDocument({ children }: { children: ReactNode }) {
	return (
		<html lang="en">
			<head>
				<HeadContent />
			</head>
			<body>
				<SiteChrome>{children}</SiteChrome>
				<Scripts />
			</body>
		</html>
	);
}
