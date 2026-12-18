import { FlaskConical, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";

import type { ScrapersView } from "./useScraperDerivedStats";

export function ValidationControls({ view }: { view: ScrapersView }) {
	const {
		validationMunicipalityId,
		handleValidationMunicipalityChange,
		municipalities,
		validationSourceUrl,
		setValidationSourceUrl,
		validationPlatform,
		setValidationPlatform,
		handleValidateScraper,
		canRunValidation,
		isValidating,
	} = view;
	return (
		<div className="grid md:grid-cols-[minmax(180px,260px)_1fr_minmax(130px,170px)_auto] gap-3">
			<Select
				value={validationMunicipalityId}
				onValueChange={handleValidationMunicipalityChange}
			>
				<SelectTrigger className="h-9 text-xs">
					<SelectValue placeholder="Municipality" />
				</SelectTrigger>
				<SelectContent>
					<SelectItem value="source-url">Source URL only</SelectItem>
					{municipalities?.map((muni) => (
						<SelectItem key={muni._id} value={muni._id}>
							{muni.name}, {muni.state}
						</SelectItem>
					))}
				</SelectContent>
			</Select>

			<Input
				value={validationSourceUrl}
				onChange={(event) => setValidationSourceUrl(event.target.value)}
				placeholder="Meetings source URL"
				className="h-9 text-xs"
			/>

			<Select value={validationPlatform} onValueChange={setValidationPlatform}>
				<SelectTrigger className="h-9 text-xs">
					<SelectValue placeholder="Platform" />
				</SelectTrigger>
				<SelectContent>
					<SelectItem value="auto">Auto</SelectItem>
					<SelectItem value="civicplus">CivicPlus</SelectItem>
					<SelectItem value="granicus">Granicus</SelectItem>
					<SelectItem value="generic">Generic</SelectItem>
					<SelectItem value="manual">Manual</SelectItem>
				</SelectContent>
			</Select>

			<Button
				variant="outline"
				size="sm"
				onClick={handleValidateScraper}
				disabled={!canRunValidation || isValidating}
				className="h-9"
			>
				{isValidating ? (
					<Loader2 className="h-3 w-3 animate-spin mr-1.5" />
				) : (
					<FlaskConical className="h-3 w-3 mr-1.5" />
				)}
				Validate
			</Button>
		</div>
	);
}
