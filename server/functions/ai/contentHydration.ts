import { extractText } from "unpdf";
import { htmlToText, normalizeUrl } from "../../scrapers/utils";
import { fetchPublicSource } from "../../sourceFetch";
import { ocrPdf } from "./ocrPdf";

export const MAX_CONTENT_LENGTH = 45000;
const MIN_EXTRACTED_CONTENT_LENGTH = 100;
export async function hydrateContentFromSourceUrl(args: {
	sourceUrl?: string;
	meetingsPageUrl?: string;
}): Promise<string | null> {
	if (!args.sourceUrl) return null;
	// Skip obvious listing pages. Those pages are not meeting-specific content.
	if (
		args.meetingsPageUrl &&
		normalizeUrl(args.sourceUrl) === normalizeUrl(args.meetingsPageUrl) &&
		!isLikelyDocumentUrl(args.sourceUrl)
	) {
		return null;
	}
	const response = await fetchPublicSource(args.sourceUrl, {
		headers: {
			"User-Agent":
				"Mozilla/5.0 (compatible; CivicObservatory/1.0; +https://civicobservatory.com)",
			Accept:
				"text/html,application/xhtml+xml,application/xml;q=0.9,application/pdf,*/*;q=0.8",
		},
	});
	if (!response.ok) {
		throw new Error(
			`Failed to load source URL for summarization (${response.status})`,
		);
	}
	const contentType = response.headers.get("content-type") ?? "";
	const maybePdfFromUrl = isPdfResource(args.sourceUrl, contentType);
	const arrayBuffer = await response.arrayBuffer();
	const bytes = new Uint8Array(arrayBuffer);
	const isPdf = isPdfContent(bytes, contentType, maybePdfFromUrl);
	if (isPdf) {
		const extracted = await extractTextFromPdf(arrayBuffer);
		return finalizeExtractedContent(extracted);
	}
	const html = new TextDecoder("utf-8").decode(bytes);
	return finalizeExtractedContent(htmlToText(html));
}
function isLikelyDocumentUrl(url: string): boolean {
	return (
		/\.pdf(\?|#|$)/i.test(url) ||
		/\/ViewFile/i.test(url) ||
		/\/View\.ashx/i.test(url)
	);
}
function isPdfResource(url: string, contentType: string): boolean {
	return (
		contentType.toLowerCase().includes("application/pdf") ||
		url.toLowerCase().includes(".pdf") ||
		url.includes("ViewFile") ||
		url.includes("View.ashx")
	);
}
function isPdfContent(
	bytes: Uint8Array,
	contentType: string,
	maybePdfFromUrl: boolean,
): boolean {
	const hasPdfContentType = contentType
		.toLowerCase()
		.includes("application/pdf");
	const hasPdfMagicBytes =
		bytes.length >= 4 &&
		bytes[0] === 0x25 &&
		bytes[1] === 0x50 &&
		bytes[2] === 0x44 &&
		bytes[3] === 0x46; // %PDF
	// URL hints are useful, but only trust them when bytes also look like PDF.
	return (
		hasPdfContentType ||
		hasPdfMagicBytes ||
		(maybePdfFromUrl && hasPdfMagicBytes)
	);
}
async function extractTextFromPdf(arrayBuffer: ArrayBuffer): Promise<string> {
	// Copy the buffer because unpdf/pdfjs may detach the ArrayBuffer
	// (transferring it to a worker), leaving the original empty.
	const original = new Uint8Array(arrayBuffer);
	const copy = new Uint8Array(original);
	const { text } = await extractText(copy, { mergePages: true });
	// If direct extraction returned enough text, use it
	if (text.trim().length >= MIN_EXTRACTED_CONTENT_LENGTH) {
		return text;
	}
	// Fall back to OCR for scanned/image-only PDFs
	console.log(
		`[extractTextFromPdf] Direct: ${text.trim().length} chars → OCR fallback (${original.length}b)`,
	);
	return ocrPdf(original);
}
function finalizeExtractedContent(content: string): string | null {
	const trimmed = content.trim();
	if (trimmed.length < MIN_EXTRACTED_CONTENT_LENGTH) {
		return null;
	}
	if (trimmed.length > MAX_CONTENT_LENGTH) {
		return `${trimmed.slice(0, MAX_CONTENT_LENGTH)}\n\n[Content truncated due to length...]`;
	}
	return trimmed;
}
