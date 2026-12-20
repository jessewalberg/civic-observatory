// The checks a docket-v1 bundle's fields are held to (docket-bundle.ts).
export type Check = (value: unknown) => boolean;
export const string = (most: number): Check => {
	return (value) =>
		typeof value === "string" &&
		value.trim() !== "" &&
		value.length <= most &&
		!/\p{Cc}/u.test(value.replace(/[\t\n]/g, ""));
};
export const withLetter =
	(check: Check): Check =>
	(value) =>
		check(value) && /\p{L}/u.test(String(value));
export const orNull =
	(check: Check): Check =>
	(value) =>
		value === null || check(value);
export const oneOf =
	(values: readonly string[]): Check =>
	(value) =>
		typeof value === "string" && values.includes(value);
export const boolean: Check = (value) => typeof value === "boolean";
export const count: Check = (value) =>
	typeof value === "number" && Number.isInteger(value) && value >= 0;
export const date: Check = (value) => {
	if (typeof value !== "string" || !/^\d{4}-\d\d-\d\d$/.test(value))
		return false;
	const time = new Date(`${value}T00:00:00Z`);
	return !Number.isNaN(time.getTime()) && time.toISOString().startsWith(value);
};
export const instant: Check = (value) =>
	typeof value === "string" &&
	/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(value) &&
	!Number.isNaN(Date.parse(value));
export const url: Check = (value) => {
	if (typeof value !== "string" || value.length > 2000) return false;
	if (!/^https:\/\/[^\s"<>\\]+$/.test(value)) return false;
	try {
		const parsed = new URL(value);
		return parsed.protocol === "https:" && !parsed.username && !parsed.password;
	} catch {
		return false;
	}
};

export interface Field {
	check: Check;
	optional?: true;
}
export const field = (check: Check): Field => ({ check });
export const maybe = (check: Check): Field => ({ check, optional: true });
export type Shape = Record<string, Field>;
