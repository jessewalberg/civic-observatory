import { createFileRoute } from "@tanstack/react-router";
import { Effect } from "effect";
import { ORIGIN } from "@/lib/site";
import { readAddresses } from "@/server/docket";
import { attempt } from "@/server/errors";
import { serve } from "@/server/observability";

// The pages that answer 200, without lists past the first. Slugs and ids are
// lower-case letters, digits and hyphens (scripts/load-docket.ts refuses any
// other), so none needs XML escaping. Lastmod dates come from the release and
// item collection timestamps in D1, never the request time.
const dayOf = (iso: string | null): string | null =>
	iso && /^\d{4}-\d\d-\d\d/.test(iso) ? iso.slice(0, 10) : null;

const xml = (entries: { path: string; lastmod: string | null }[]) =>
	`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
	.map(({ path, lastmod }) =>
		lastmod
			? `  <url><loc>${ORIGIN}${path}</loc><lastmod>${lastmod}</lastmod></url>`
			: `  <url><loc>${ORIGIN}${path}</loc></url>`,
	)
	.join("\n")}
</urlset>
`;

export const Route = createFileRoute("/sitemap.xml")({
	server: {
		handlers: {
			GET: ({ request }) =>
				serve(request, "sitemap", () =>
					attempt(readAddresses).pipe(
						Effect.map(({ generatedAt, towns, items }) => {
							const releaseDay = dayOf(generatedAt);
							return new Response(
								xml([
									{ path: "/", lastmod: releaseDay },
									{ path: "/method", lastmod: releaseDay },
									{ path: "/privacy", lastmod: releaseDay },
									{ path: "/terms", lastmod: releaseDay },
									...towns.map((slug) => ({
										path: `/town/${slug}`,
										lastmod: releaseDay,
									})),
									...items.map(({ id, collectedAt }) => ({
										path: `/item/${id}`,
										lastmod: dayOf(collectedAt) ?? releaseDay,
									})),
								]),
								{
									headers: {
										"Content-Type": "application/xml; charset=utf-8",
										// It lists what can be withdrawn.
										"Cache-Control": "public, max-age=0, must-revalidate",
									},
								},
							);
						}),
					),
				),
		},
	},
});
