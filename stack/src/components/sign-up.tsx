// The sign-up, the paid intent and the removal. The only part of the site that
// runs in the browser.
import {
	type FormEvent,
	useEffect,
	useId,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { ROLES, type Town } from "@/lib/docket";
import { SIGN_UP, TOKEN_KEY } from "@/lib/site";
import { sendIntent, sendRemoval, submitSignup } from "@/server/functions";

/** What the button says, word for word. */
const INTENT = "Tell me when paid instant alerts launch, $29 a month";
const TRY_AGAIN = "That did not go through. Please try again in a minute.";

// Panel changes are announced by focus. Other messages use the live output.
type Feedback = string | { action: "signup" | "removal"; message: string };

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
			{saved ? (
				<SignedUp
					key={saved.key}
					token={saved.token}
					forget={forget}
					say={setSaid}
				/>
			) : open ? (
				<SignUpForm
					towns={towns}
					ready={saved !== undefined}
					keep={keep}
					say={setSaid}
				/>
			) : (
				<p>Sign-up is not open yet. The docket is free to read.</p>
			)}
			{typeof said === "string" && (
				<output className="said" ref={line}>
					{said}
				</output>
			)}
		</section>
	);
}

function SignUpForm({
	towns,
	keep,
	ready,
	say,
}: {
	towns: Town[];
	ready: boolean;
	keep: (token: string) => void;
	say: (words: Feedback) => void;
}) {
	const [busy, setBusy] = useState(false);
	const submit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const form = event.currentTarget;
		const data = new FormData(form);
		const chosen = data.getAll("towns").map(String);
		if (chosen.length === 0) {
			say("Choose at least one town.");
			form.querySelector<HTMLInputElement>('input[name="towns"]')?.focus();
			return;
		}
		setBusy(true);
		say("");
		try {
			const answer = await submitSignup({
				data: {
					email: String(data.get("email") ?? ""),
					role: String(data.get("role") ?? ""),
					towns: chosen,
					company: String(data.get("company") ?? ""),
				},
			});
			if (answer.status === "ok") {
				say({ action: "signup", message: "Signed up." });
				keep(answer.token);
			} else if (answer.status === "limited")
				say(
					`Too many sign-ups for now. Please try again in ${Math.ceil(answer.retryAfter / 60)} minutes.`,
				);
			else if (answer.status === "closed") say("Sign-up is not open now.");
			else if (answer.status === "invalid")
				say(
					answer.field === "email"
						? "Enter an email address."
						: answer.field === "role"
							? "Choose the role that fits you best."
							: "Choose at least one town.",
				);
			else say(TRY_AGAIN);
		} catch {
			say(TRY_AGAIN);
		} finally {
			setBusy(false);
		}
	};
	const all = (event: { currentTarget: HTMLButtonElement }, on: boolean) => {
		for (const box of event.currentTarget.form?.querySelectorAll<HTMLInputElement>(
			'input[name="towns"]',
		) ?? [])
			box.checked = on;
	};
	return (
		<form method="post" onSubmit={submit} data-ready={ready}>
			<p>
				Pick the towns you follow. We will email you when email alerts start,
				and you can flag interest in instant alerts once you sign up. No email
				is sent now.
			</p>
			<div className="fields">
				<label>
					Email
					<input
						type="email"
						name="email"
						autoComplete="email"
						maxLength={254}
						required
					/>
				</label>
				<label>
					Your work
					<select name="role" required defaultValue="">
						<option value="" disabled>
							Choose one
						</option>
						{Object.entries(ROLES).map(([value, label]) => (
							<option key={value} value={value}>
								{label}
							</option>
						))}
					</select>
				</label>
			</div>
			<fieldset>
				<legend>Towns</legend>
				<div className="towns">
					{towns.map(({ slug, town }) => (
						<label key={slug} className="tick">
							<input type="checkbox" name="towns" value={slug} />
							{town}
						</label>
					))}
				</div>
				<p className="links">
					<button
						type="button"
						className="plain-button"
						disabled={!ready}
						onClick={(event) => all(event, true)}
					>
						Choose all
					</button>
					<button
						type="button"
						className="plain-button"
						disabled={!ready}
						onClick={(event) => all(event, false)}
					>
						Choose none
					</button>
				</p>
			</fieldset>
			<div className="unseen" aria-hidden="true">
				<label>
					Company
					<input name="company" tabIndex={-1} autoComplete="off" />
				</label>
			</div>
			<p className="links">
				<button type="submit" disabled={!ready || busy}>
					{busy ? "Signing up" : "Sign up"}
				</button>
				<a href="/privacy">What we store</a>
			</p>
			<noscript>
				<p>Signing up needs JavaScript. Reading the docket does not.</p>
			</noscript>
		</form>
	);
}

function SignedUp({
	forget,
	token,
	say,
}: {
	forget: () => void;
	token: string;
	say: (words: Feedback) => void;
}) {
	const [busy, setBusy] = useState(false);
	const run = async (call: () => Promise<void>) => {
		setBusy(true);
		say("");
		try {
			await call();
		} catch {
			say(TRY_AGAIN);
		} finally {
			setBusy(false);
		}
	};
	const intent = () =>
		run(async () => {
			const { status } = await sendIntent({ data: { token } });
			if (status === "recorded")
				say("Noted. We will tell you. This is not an order.");
			else if (status === "unknown") {
				forget();
				say({
					action: "removal",
					message: "The sign-up this browser made is no longer stored.",
				});
			} else say(TRY_AGAIN);
		});
	const remove = () =>
		run(async () => {
			const { status } = await sendRemoval({ data: { token } });
			if (status !== "done") return say(TRY_AGAIN);
			forget();
			say({
				action: "removal",
				message:
					"Done. This sign-up is deleted. If another remains in this browser, you can remove it here too.",
			});
		});
	return (
		<>
			<p>
				No email is sent now. We will write when alerts start for your towns.
			</p>
			<p className="links">
				<button type="button" disabled={busy} onClick={intent}>
					{INTENT}
				</button>
			</p>
			<p className="links">
				<button
					type="button"
					className="plain-button"
					disabled={busy}
					onClick={remove}
				>
					Remove my address
				</button>
			</p>
		</>
	);
}
