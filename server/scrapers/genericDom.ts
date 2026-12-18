import type { AnyNode, Element } from "domhandler";

/**
 * Type guard to check if a node is an Element
 */
export function isElement(node: AnyNode): node is Element {
	return node.type === "tag";
}

/**
 * Clean up meeting title
 */
export function cleanTitle(title: string): string {
	return title
		.replace(/\s+/g, " ")
		.replace(/^[-–—•]\s*/, "")
		.replace(/\s*[-–—]$/, "")
		.substring(0, 200) // Limit length
		.trim();
}

/** Date patterns to look for in text */
export const DATE_REGEX =
	/\d{1,2}\/\d{1,2}\/\d{2,4}|\d{4}-\d{2}-\d{2}|\d{1,2}-\d{1,2}-\d{4}|\d{1,2}\.\d{1,2}\.\d{2,4}|\w+\s+\d{1,2},?\s+\d{4}|\d{1,2}\s+\w+\s+\d{4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\.?\s+\d{1,2}/;
