import { Building2, CheckCircle2, Circle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { ActivationView } from "./useActivationHandlers";

export function ActivationMunicipalityList({
	view,
	municipalities,
}: {
	view: ActivationView;
	municipalities: NonNullable<ActivationView["municipalities"]>;
}) {
	const {
		setIsCoverageRequestOpen,
		selectedMunicipalityId,
		setSelectedMunicipalityId,
	} = view;
	return (
		<Card className="overflow-hidden">
			<div className="border-b border-border p-4">
				<div className="flex items-center justify-between gap-3">
					<div>
						<h2 className="font-display text-lg font-semibold text-foreground">
							Choose municipality
						</h2>
						<p className="text-sm text-muted-foreground">
							{municipalities.length} covered{" "}
							{municipalities.length === 1 ? "municipality" : "municipalities"}
						</p>
					</div>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						onClick={() => setIsCoverageRequestOpen(true)}
					>
						Request coverage
					</Button>
				</div>
			</div>
			{municipalities.length === 0 ? (
				<div className="flex flex-col items-center justify-center p-10 text-center">
					<div className="mb-4 rounded-full bg-muted p-4">
						<Building2 className="h-8 w-8 text-muted-foreground" />
					</div>
					<h3 className="font-display text-xl font-semibold text-foreground">
						No covered municipality found
					</h3>
					<p className="mt-2 max-w-md text-sm text-muted-foreground">
						Send a coverage request and continue exploring available
						municipalities.
					</p>
					<Button
						type="button"
						className="mt-5"
						onClick={() => setIsCoverageRequestOpen(true)}
					>
						Request coverage
					</Button>
				</div>
			) : (
				<div className="divide-y divide-border">
					{municipalities.map((municipality) => {
						const isSelected = selectedMunicipalityId === municipality._id;
						return (
							<button
								key={municipality._id}
								type="button"
								onClick={() => setSelectedMunicipalityId(municipality._id)}
								className={cn(
									"flex w-full items-center justify-between gap-4 p-4 text-left transition-colors hover:bg-muted/60",
									isSelected && "bg-primary/5",
								)}
							>
								<div className="min-w-0">
									<div className="flex flex-wrap items-center gap-2">
										<p className="font-medium text-foreground">
											{municipality.name}
										</p>
										{municipality.isVerified && (
											<Badge variant="secondary" className="text-xs">
												Verified
											</Badge>
										)}
									</div>
									<p className="mt-1 text-sm text-muted-foreground">
										{municipality.county
											? `${municipality.county}, ${municipality.state}`
											: municipality.state}
									</p>
								</div>
								{isSelected ? (
									<CheckCircle2 className="h-5 w-5 text-primary" />
								) : (
									<Circle className="h-5 w-5 text-muted-foreground" />
								)}
							</button>
						);
					})}
				</div>
			)}
		</Card>
	);
}
