import { Button } from "@/components/ui/button";

export function JobRetryForm({
	checked,
	setChecked,
	note,
	setNote,
	busy,
	onRequeue,
}: {
	checked: boolean;
	setChecked: (value: boolean) => void;
	note: string;
	setNote: (value: string) => void;
	busy: boolean;
	onRequeue: () => Promise<void>;
}) {
	return (
		<form
			className="mt-4 space-y-3"
			onSubmit={(event) => {
				event.preventDefault();
				void onRequeue();
			}}
		>
			<label className="block">
				<input
					type="checkbox"
					checked={checked}
					onChange={(event) => setChecked(event.target.checked)}
				/>{" "}
				I checked external provider results and this job is safe to replay.
			</label>
			<label className="block">
				Reconciliation evidence (no credentials)
				<textarea
					className="block w-full rounded border bg-background p-2"
					minLength={12}
					maxLength={400}
					required
					value={note}
					onChange={(event) => setNote(event.target.value)}
				/>
			</label>
			<Button
				type="submit"
				disabled={!checked || note.trim().length < 12 || busy}
			>
				{busy ? "Queuing…" : "Retry reconciled job"}
			</Button>
		</form>
	);
}
