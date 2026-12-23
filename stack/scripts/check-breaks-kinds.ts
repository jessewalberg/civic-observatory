export interface ReleaseBreak {
	what: string;
	check: "guard" | "load" | "release";
	/** What the check must say when it fails. */
	says: RegExp;
	/** And what it must show of it. */
	shows?: RegExp;
	file: string;
	from: string;
	to: string;
	/** The only cases the check runs (STACK_GUARD_CASE, STACK_RELEASE_CASE). */
	only?: string;
}

export const INFRA = "scripts/infra.ts";
export const STACK = "alchemy.run.ts";
export const REMOTE = "scripts/remote-d1.ts";
export const LOAD = "scripts/load-docket.ts";
export const MOVE = "scripts/production-domain.ts";
export const LIVE = "scripts/check-production.ts";
export const LOG = "scripts/public-log.ts";
export const ALCHEMY = "scripts/alchemy-output.ts";
export const RUN = "../.github/workflows/production.yml";
export const CI = "../.github/workflows/deploy.yml";

export const guard = (
	what: string,
	only: string,
	file: string,
	from: string,
	to: string,
): ReleaseBreak => ({
	what,
	check: "guard",
	only,
	says: new RegExp(
		`check:guard failed: .*${only.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`,
	),
	file,
	from,
	to,
});
export const load = (
	what: string,
	says: RegExp,
	file: string,
	from: string,
	to: string,
): ReleaseBreak => ({ what, check: "load", says, file, from, to });
export const release = (
	what: string,
	only: string,
	file: string,
	from: string,
	to: string,
	shows?: RegExp,
): ReleaseBreak => ({
	what,
	check: "release",
	only,
	says: new RegExp(
		`check:release failed: .*${only.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`,
	),
	shows,
	file,
	from,
	to,
});
/** A break of the workflows or the tree: the facts are read first, whatever runs. */
export const facts = (
	what: string,
	says: RegExp,
	file: string,
	from: string,
	to: string,
): ReleaseBreak => ({
	what,
	check: "release",
	only: "facts",
	says,
	file,
	from,
	to,
});
