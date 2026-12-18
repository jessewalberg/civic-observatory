import { type FormEvent, useState } from "react";
import { ROLES, type Town } from "@/lib/docket";
import { submitSignup } from "@/server/functions";
import { type Feedback, TRY_AGAIN } from "./sign-up-shared";

type SignupAnswer = Awaited<ReturnType<typeof submitSignup>>;

/** What to tell the reader about a sign-up the server answered. */
function answerFeedback(answer: SignupAnswer): Feedback {
	if (answer.status === "ok")
		return { action: "signup", message: "Signed up." };
	if (answer.status === "limited")
		return `Too many sign-ups for now. Please try again in ${Math.ceil(answer.retryAfter / 60)} minutes.`;
	if (answer.status === "closed") return "Sign-up is not open now.";
	if (answer.status === "invalid")
		return answer.field === "email"
			? "Enter an email address."
			: answer.field === "role"
				? "Choose the role that fits you best."
				: "Choose at least one town.";
	return TRY_AGAIN;
}

function setAll(event: { currentTarget: HTMLButtonElement }, on: boolean) {
	for (const box of event.currentTarget.form?.querySelectorAll<HTMLInputElement>(
		'input[name="towns"]',
	) ?? [])
		box.checked = on;
}

function AccountFields() {
	return (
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
	);
}

function TownFieldset({ towns, ready }: { towns: Town[]; ready: boolean }) {
	return (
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
					onClick={(event) => setAll(event, true)}
				>
					Choose all
				</button>
				<button
					type="button"
					className="plain-button"
					disabled={!ready}
					onClick={(event) => setAll(event, false)}
				>
					Choose none
				</button>
			</p>
		</fieldset>
	);
}

export function SignUpForm({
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
			say(answerFeedback(answer));
			if (answer.status === "ok") keep(answer.token);
		} catch {
			say(TRY_AGAIN);
		} finally {
			setBusy(false);
		}
	};
	return (
		<form method="post" onSubmit={submit} data-ready={ready}>
			<p>
				Pick the towns you follow. We will email you when email alerts start,
				and you can flag interest in instant alerts once you sign up. No email
				is sent now.
			</p>
			<AccountFields />
			<TownFieldset towns={towns} ready={ready} />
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
