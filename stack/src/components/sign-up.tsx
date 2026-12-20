// The sign-up, the paid intent and the removal. The only part of the site that
// runs in the browser.
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { Town } from "@/lib/docket";
import { SIGN_UP, TOKEN_KEY } from "@/lib/site";
import { SignUpForm } from "./sign-up-form";
import type { Feedback } from "./sign-up-shared";
import { SignedUp } from "./signed-up";

// One entry per submission. Even a shared array could lose a write if two
// tabs finished signing up together. Earlier versions used TOKEN_KEY alone.
const prefix = `${TOKEN_KEY}:`;
type Saved = { key: string; token: string };
const isOurs = (key: string) => key === TOKEN_KEY || key.startsWith(prefix);

function readSaved(): Saved | null {
	try {
		for (const key of Object.keys(localStorage)) {
			if (!isOurs(key)) continue;
			const token = localStorage.getItem(key);
			if (token && /^[0-9a-f]{64}$/.test(token)) return { key, token };
		}
	} catch {
		// Storage can be refused.
	}
	return null;
}

export function SignUp({ open, towns }: { open: boolean; towns: Town[] }) {
	// Undefined until hydration. A tab keeps its own token until it is removed.
	const [saved, setSaved] = useState<Saved | null>();
	const savedRef = useRef<Saved | null | undefined>(saved);
	savedRef.current = saved;
	useEffect(() => {
		const changed = (event: StorageEvent) => {
			if (
				event.storageArea !== localStorage ||
				(event.key !== null && !isOurs(event.key))
			)
				return;
			const current = savedRef.current;
			if (current && event.key !== null && event.key !== current.key) return;
			const next = readSaved();
			savedRef.current = next;
			setSaved(next);
			if (next?.key !== current?.key || next?.token !== current?.token)
				setSaid("");
		};
		window.addEventListener("storage", changed);
		const initial = readSaved();
		savedRef.current = initial;
		setSaved(initial);
		return () => window.removeEventListener("storage", changed);
	}, []);
	const keep = (token: string) => {
		const key = prefix + crypto.randomUUID();
		try {
			localStorage.setItem(key, token);
		} catch {
			// Kept for this page only.
		}
		const entry = { key, token };
		savedRef.current = entry;
		setSaved(entry);
	};
	const forget = () => {
		if (!saved) return;
		try {
			localStorage.removeItem(saved.key);
		} catch {
			// Storage was refused.
		}
		const next = readSaved();
		if (savedRef.current === saved) savedRef.current = next;
		setSaved((current) => (current === saved ? next : current));
	};
	const [said, setSaid] = useState<Feedback>("");
	const resultId = useId();
	const section = useRef<HTMLElement>(null);
	const heading = useRef<HTMLHeadingElement>(null);
	const line = useRef<HTMLOutputElement>(null);
	// Only a local action should move focus, never hydration or another tab.
	useLayoutEffect(() => {
		if (typeof said === "string") {
			if (said) line.current?.scrollIntoView({ block: "nearest" });
			return;
		}
		heading.current?.focus({ preventScroll: true });
		section.current?.scrollIntoView({ block: "start" });
	}, [said]);
	return (
		<section id={SIGN_UP} className="sign-up" ref={section}>
			<h2
				ref={heading}
				tabIndex={-1}
				aria-describedby={
					typeof said !== "string" && said.action === "removal"
						? resultId
						: undefined
				}
			>
				{saved
					? "This browser signed up"
					: "Get Tolland County land-use alerts"}
			</h2>
			{typeof said !== "string" && (
				<output className="said" id={resultId} aria-live="off">
					{said.message}
				</output>
			)}
			<SignUpBody
				saved={saved}
				open={open}
				towns={towns}
				keep={keep}
				forget={forget}
				say={setSaid}
			/>
			{typeof said === "string" && (
				<output className="said" ref={line}>
					{said}
				</output>
			)}
		</section>
	);
}

function SignUpBody({
	saved,
	open,
	towns,
	keep,
	forget,
	say,
}: {
	saved: Saved | null | undefined;
	open: boolean;
	towns: Town[];
	keep: (token: string) => void;
	forget: () => void;
	say: (words: Feedback) => void;
}) {
	if (saved)
		return (
			<SignedUp key={saved.key} token={saved.token} forget={forget} say={say} />
		);
	if (open)
		return (
			<SignUpForm
				towns={towns}
				ready={saved !== undefined}
				keep={keep}
				say={say}
			/>
		);
	return <p>Sign-up is not open yet. The docket is free to read.</p>;
}
