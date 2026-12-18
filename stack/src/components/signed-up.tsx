import { useState } from "react";
import { sendIntent, sendRemoval } from "@/server/functions";
import { type Feedback, INTENT, TRY_AGAIN } from "./sign-up-shared";

export function SignedUp({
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
