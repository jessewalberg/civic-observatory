/** What the button says, word for word. */
export const INTENT = "Tell me when paid instant alerts launch, $29 a month";
export const TRY_AGAIN =
	"That did not go through. Please try again in a minute.";

// Panel changes are announced by focus. Other messages use the live output.
export type Feedback =
	| string
	| { action: "signup" | "removal"; message: string };
