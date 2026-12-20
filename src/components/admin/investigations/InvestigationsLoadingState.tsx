import { Loader2 } from "lucide-react";

export function InvestigationsLoadingState() {
	return (
		<div className="min-h-screen bg-background flex items-center justify-center">
			<Loader2 className="h-8 w-8 animate-spin text-primary" />
		</div>
	);
}
