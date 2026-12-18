export type Platform = "granicus" | "civicplus" | "generic" | "manual";

export interface MunicipalityFormData {
	name: string;
	state: string;
	county: string;
	population: string;
	timezone: string;
	websiteUrl: string;
	meetingsPageUrl: string;
	platform: Platform;
	frequencyHours: string;
	isActive: boolean;
	isVerified: boolean;
}

export const initialFormData: MunicipalityFormData = {
	name: "",
	state: "",
	county: "",
	population: "",
	timezone: "America/New_York",
	websiteUrl: "",
	meetingsPageUrl: "",
	platform: "manual",
	frequencyHours: "24",
	isActive: true,
	isVerified: false,
};
