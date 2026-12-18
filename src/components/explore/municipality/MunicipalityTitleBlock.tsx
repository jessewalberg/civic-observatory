import { FileText, MapPin, Users } from "lucide-react";
import { CoverageReliabilityBadge } from "@/components/CoverageReliabilityBadge";
import { Badge } from "@/components/ui/badge";
import type { MunicipalityDetailView } from "./useMunicipalityDetailData";

export function MunicipalityTitleBlock({
	view,
	municipality,
}: {
	view: MunicipalityDetailView;
	municipality: NonNullable<MunicipalityDetailView["municipality"]>;
}) {
	const { meetingCount } = view;
	return (
		<div>
			<div className="flex items-center gap-3 mb-2">
				<h1 className="font-display text-3xl md:text-4xl font-bold text-foreground">
					{municipality.name}
				</h1>
				{municipality.coverageBadge ? (
					<CoverageReliabilityBadge
						badge={municipality.coverageBadge}
						showLastChecked
					/>
				) : municipality.isVerified ? (
					<Badge variant="secondary">Verified</Badge>
				) : null}
			</div>
			<div className="flex flex-wrap items-center gap-4 text-muted-foreground">
				<div className="flex items-center gap-1.5">
					<MapPin className="h-4 w-4" />
					<span>
						{municipality.county
							? `${municipality.county}, ${municipality.state}`
							: municipality.state}
					</span>
				</div>
				{municipality.population && (
					<div className="flex items-center gap-1.5">
						<Users className="h-4 w-4" />
						<span>{municipality.population.toLocaleString()} residents</span>
					</div>
				)}
				{meetingCount !== undefined && (
					<div className="flex items-center gap-1.5">
						<FileText className="h-4 w-4" />
						<span>{meetingCount} meetings</span>
					</div>
				)}
			</div>
		</div>
	);
}
