export function UploadCharacterCount({ content }: { content: string }) {
	return (
		<p className="text-sm text-muted-foreground">
			{content.length.toLocaleString()} characters
			{content.length < 100 && (
				<span className="text-amber-500"> (minimum 100 required)</span>
			)}
			{content.length > 50000 && (
				<span className="text-red-500"> (maximum 50,000 exceeded)</span>
			)}
		</p>
	);
}
