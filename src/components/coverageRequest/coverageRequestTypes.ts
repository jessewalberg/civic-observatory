export type CoverageRequestDialogProps = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	defaultMunicipalityName?: string;
	defaultState?: string;
	defaultTopicInterests?: string[];
	auth?: {
		userEmail?: string;
		isAuthenticated: boolean;
		isLoading: boolean;
	};
};
