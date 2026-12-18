export function JobAttemptHistory({
	attempts,
}: {
	attempts:
		| ReadonlyArray<{
				attempt: number;
				state: string;
				error: string | null;
				reconciliation: string | null;
		  }>
		| undefined;
}) {
	return (
		<ol className="my-3 space-y-3">
			{attempts?.map((attempt) => (
				<li key={attempt.attempt}>
					<strong>
						Attempt {attempt.attempt}: {attempt.state}
					</strong>
					<p className="break-all">{attempt.error}</p>
					{attempt.reconciliation && (
						<p>Reconciliation: {attempt.reconciliation}</p>
					)}
				</li>
			))}
		</ol>
	);
}
