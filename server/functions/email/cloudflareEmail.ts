import { env } from "../../env";
import type { SendEmailResult } from "./deliveryTypes";

const FROM_ADDRESS = env.EMAIL_FROM_ADDRESS ?? "alerts@civicobservatory.com";
const FROM_NAME = "Civic Observatory";
const CLOUDFLARE_API_BASE = "https://api.cloudflare.com/client/v4";

export interface CloudflareSendInput {
	apiToken: string;
	accountId: string;
	to: string;
	subject: string;
	html: string;
	text: string;
	replyTo?: string;
	deliveryKey?: string;
}

export async function sendViaCloudflare(
	input: CloudflareSendInput,
): Promise<SendEmailResult> {
	try {
		const headers: Record<string, string> = {
			"Content-Type": "application/json",
			Authorization: `Bearer ${input.apiToken}`,
			"User-Agent": "civic-observatory/1.0",
		};
		const emailHeaders: Record<string, string> = {};
		if (input.deliveryKey) {
			emailHeaders["X-Civic-Delivery-Key"] = input.deliveryKey;
		}
		const response = await fetch(
			`${CLOUDFLARE_API_BASE}/accounts/${input.accountId}/email/sending/send`,
			{
				method: "POST",
				signal: AbortSignal.timeout(30_000),
				headers,
				body: JSON.stringify({
					from: {
						address: FROM_ADDRESS,
						name: FROM_NAME,
					},
					to: input.to,
					subject: input.subject,
					html: input.html,
					text: input.text,
					...(input.replyTo ? { reply_to: input.replyTo } : {}),
					...(Object.keys(emailHeaders).length > 0
						? { headers: emailHeaders }
						: {}),
				}),
			},
		);
		return await interpretResponse(response, input.to);
	} catch (error) {
		const errorMessage =
			error instanceof Error ? error.message : "Unknown error";
		console.error("Failed to send email:", errorMessage);
		return { success: false, error: errorMessage, retryable: true };
	}
}

async function interpretResponse(
	response: Response,
	recipient: string,
): Promise<SendEmailResult> {
	if (!response.ok) {
		const errorMessage = await cloudflareErrorMessage(response);
		console.error(
			`Cloudflare Email API error (${response.status}):`,
			errorMessage,
		);
		const retryable = isRetryableCloudflareStatus(response.status);
		return {
			success: false,
			error: `Cloudflare Email API error: ${response.status} ${errorMessage}`,
			...(retryable ? { retryable } : {}),
		};
	}
	const data = (await response.json()) as CloudflareEmailResponse;
	if (data.success === false) {
		const errorMessage = cloudflareErrors(data) || "send failed";
		console.error("Cloudflare Email send failed:", errorMessage);
		return {
			success: false,
			error: `Cloudflare Email API error: ${errorMessage}`,
		};
	}
	if (cloudflarePermanentBounce(data, recipient)) {
		return {
			success: false,
			error: "Cloudflare Email API reported permanent bounce",
		};
	}
	const acceptedId = cloudflareAcceptedId(data);
	if (!acceptedId) {
		return {
			success: false,
			error: "Cloudflare Email API response missing accepted recipient",
		};
	}
	return { success: true, id: acceptedId };
}

type CloudflareEmailResponse = {
	success?: boolean;
	errors?: Array<{
		code?: number;
		message?: string;
	}>;
	message_id?: string;
	delivered?: string[];
	queued?: string[];
	permanent_bounces?: string[];
	result?: {
		message_id?: string;
		delivered?: string[];
		queued?: string[];
		permanent_bounces?: string[];
	} | null;
};
async function cloudflareErrorMessage(response: Response): Promise<string> {
	try {
		const text = await response.text();
		if (!text) return "send failed";
		try {
			const data = JSON.parse(text) as CloudflareEmailResponse & {
				message?: string;
			};
			const errorMessage = cloudflareErrors(data);
			if (errorMessage) return errorMessage;
			if (typeof data.message === "string") return data.message;
		} catch {
			return text;
		}
		return text;
	} catch {
		return "send failed";
	}
}
function cloudflareErrors(data: CloudflareEmailResponse): string {
	return (
		data.errors
			?.map((error) => error.message)
			.filter((message): message is string => Boolean(message))
			.join("; ") ?? ""
	);
}
function cloudflareAcceptedId(
	data: CloudflareEmailResponse,
): string | undefined {
	return (
		data.result?.message_id ??
		data.message_id ??
		data.result?.queued?.[0] ??
		data.queued?.[0] ??
		data.result?.delivered?.[0] ??
		data.delivered?.[0]
	);
}
function cloudflarePermanentBounce(
	data: CloudflareEmailResponse,
	recipient: string,
): boolean {
	const bounces = [
		...(data.result?.permanent_bounces ?? []),
		...(data.permanent_bounces ?? []),
	];
	if (!bounces.includes(recipient)) return false;
	const acceptedRecipients = [
		...(data.result?.queued ?? []),
		...(data.queued ?? []),
		...(data.result?.delivered ?? []),
		...(data.delivered ?? []),
	];
	return !acceptedRecipients.includes(recipient);
}
function isRetryableCloudflareStatus(status: number): boolean {
	return status === 429 || status >= 500;
}
