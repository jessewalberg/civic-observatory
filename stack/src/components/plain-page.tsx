// The pages that have little to say: not found, failed, gone.
import type { ReactNode } from "react";
import { CONTACT, COUNTY, plainHead, SITE_NAME } from "@/lib/site";

/** Where the skip link goes: one document, so a fixed ID. */
const CONTENT = "content";

export function SiteChrome({ children }: { children: ReactNode }) {
	return (
		<>
			<a className="skip" href={`#${CONTENT}`}>
				Skip to content
			</a>
			<header className="masthead">
				<a href="/" className="brand">
					{SITE_NAME}
				</a>
				<nav aria-label="Site">
					<a href="/">Docket</a>
					<a href="/method">Method</a>
				</nav>
			</header>
			<div id={CONTENT} tabIndex={-1}>
				{children}
			</div>
			<footer className="colophon">
				<p>
					{COUNTY}. Not a town's website, not a legal notice and not legal
					advice: the town's own document is the record.
				</p>
				<nav aria-label="About">
					<a href="/method">Method</a>
					<a href="/privacy">Privacy</a>
					<a href="/terms">Terms</a>
					<a href={`mailto:${CONTACT}`}>{CONTACT}</a>
				</nav>
			</footer>
		</>
	);
}

export function PlainPage({
	heading,
	children,
}: {
	heading: string;
	children: ReactNode;
}) {
	return (
		<main className="plain">
			<h1>{heading}</h1>
			{children}
			<p>
				<a href="/">Go to the development docket</a>
			</p>
		</main>
	);
}

export const NotFoundPage = () => (
	<PlainPage heading="Page not found">
		<p>There is nothing at this address.</p>
	</PlainPage>
);

/** It says nothing about what went wrong: the record does, for the operator. */
export const ErrorPage = () => (
	<PlainPage heading="This page could not be loaded">
		<p>Something went wrong here. Please try again in a minute.</p>
	</PlainPage>
);

/**
 * For a path of the old app: 410 Gone with a plain page, whatever the method.
 * It reads nothing from the address. The router's own trailing-slash redirect
 * passes through.
 */
export async function gone({ next }: { next: () => unknown }) {
	const { response } = (await next()) as { response: Response };
	if (response.headers.has("Location")) return response;
	return new Response(response.body, {
		status: 410,
		headers: response.headers,
	});
}

export const retiredHead = () => plainHead("This page is gone");

export const RetiredPage = () => (
	<PlainPage heading="This page is gone">
		<p>
			Civic Observatory no longer has accounts, uploads or meeting summaries. It
			is now a development docket for Tolland County, Connecticut.
		</p>
	</PlainPage>
);
