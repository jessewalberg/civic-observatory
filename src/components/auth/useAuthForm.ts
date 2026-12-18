import { useId, useState } from "react";
import { authClient } from "@/lib/session";

export function useAuthForm({
	mode,
	next,
}: {
	mode: "sign-in" | "sign-up";
	next: string;
}) {
	const formId = useId();
	const [email, setEmail] = useState("");
	const [name, setName] = useState("");
	const [password, setPassword] = useState("");
	const [message, setMessage] = useState("");
	const [busy, setBusy] = useState(false);
	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		setBusy(true);
		setMessage("");
		try {
			const result =
				mode === "sign-up"
					? await authClient.signUp.email({ email, name, password })
					: await authClient.signIn.email({ email, password });
			if (result.error) setMessage(result.error.message ?? "Sign-in failed");
			else window.location.assign(next);
		} catch {
			setMessage("Sign-in is unavailable. Please try again.");
		} finally {
			setBusy(false);
		}
	};
	const reset = async () => {
		if (!email) {
			setMessage("Enter your email first.");
			return;
		}
		setBusy(true);
		try {
			const result = await authClient.requestPasswordReset({
				email,
				redirectTo: `${window.location.origin}/reset-password`,
			});
			setMessage(
				result.error
					? "Recovery email is unavailable. Please try again later."
					: "If an account exists, a recovery link is on its way.",
			);
		} catch {
			setMessage("Recovery email is unavailable. Please try again later.");
		} finally {
			setBusy(false);
		}
	};
	return {
		formId,
		email,
		setEmail,
		name,
		setName,
		password,
		setPassword,
		message,
		busy,
		submit,
		reset,
	};
}
