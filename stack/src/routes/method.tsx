import { createFileRoute } from "@tanstack/react-router";
import {
	MethodChecks,
	MethodCorrections,
	MethodIncluded,
	MethodMissing,
	MethodRelease,
	MethodScope,
	MethodTowns,
} from "@/components/method-sections";
import { pageHead, SITE_NAME } from "@/lib/site";
import { getCoverage } from "@/server/functions";

export const Route = createFileRoute("/method")({
	loader: () => getCoverage(),
	head: () =>
		pageHead({
			path: "/method",
			title: `Method: what the docket includes and how it is checked | ${SITE_NAME}`,
			description:
				"What the development docket includes and leaves out, how each quote is checked against its document, what is missing, and how to report an error.",
		}),
	component: Method,
});

function Method() {
	const { release, towns } = Route.useLoaderData();
	return (
		<main className="prose">
			<h1>Method</h1>
			<p className="lede">
				What is in the docket, what is left out, how it is checked, and what is
				missing.
			</p>
			<MethodIncluded towns={towns.length} />
			<MethodScope />
			<MethodChecks />
			<MethodMissing />
			<MethodRelease release={release} />
			<MethodTowns towns={towns} />
			<MethodCorrections />
		</main>
	);
}
