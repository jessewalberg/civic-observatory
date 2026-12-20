import { CoverageRequestContactFields } from "@/components/coverageRequest/CoverageRequestContactFields";
import { CoverageRequestFooter } from "@/components/coverageRequest/CoverageRequestFooter";
import { CoverageRequestNotesField } from "@/components/coverageRequest/CoverageRequestNotesField";
import { CoverageRequestTopicsField } from "@/components/coverageRequest/CoverageRequestTopicsField";
import type { CoverageRequestDialogProps } from "@/components/coverageRequest/coverageRequestTypes";
import { useCoverageRequestForm } from "@/components/coverageRequest/useCoverageRequestForm";
import { US_STATES } from "@/lib/usStates";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "./ui/select";

export function CoverageRequestDialog(props: CoverageRequestDialogProps) {
	const { open, onOpenChange } = props;
	const view = useCoverageRequestForm(props);
	const {
		formId,
		municipalityName,
		setMunicipalityName,
		state,
		setState,
		handleSubmit,
	} = view;
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
				<form onSubmit={handleSubmit} className="space-y-5">
					<DialogHeader>
						<DialogTitle>Request coverage</DialogTitle>
						<DialogDescription>
							Send a municipality to the coverage queue.
						</DialogDescription>
					</DialogHeader>

					<div className="grid gap-4 sm:grid-cols-2">
						<div className="space-y-2">
							<Label htmlFor={`${formId}-municipality`}>Municipality</Label>
							<Input
								id={`${formId}-municipality`}
								value={municipalityName}
								onChange={(event) => setMunicipalityName(event.target.value)}
								placeholder="Coventry"
								required
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor={`${formId}-state`}>State</Label>
							<Select value={state} onValueChange={setState} required>
								<SelectTrigger id={`${formId}-state`} className="w-full">
									<SelectValue placeholder="Select state" />
								</SelectTrigger>
								<SelectContent>
									{US_STATES.map((stateName) => (
										<SelectItem key={stateName} value={stateName}>
											{stateName}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					</div>

					<CoverageRequestContactFields view={view} />

					<CoverageRequestTopicsField view={view} />

					<CoverageRequestNotesField view={view} />

					<CoverageRequestFooter view={view} onOpenChange={onOpenChange} />
				</form>
			</DialogContent>
		</Dialog>
	);
}
