// The site's IndexNow key (stack/README.md, "Telling search engines"). Public by
// design: the proof that the site is ours is the file named after it on the
// host, public/<key>.txt, which holds exactly the key and which the asset layer
// serves. Made once with a random generator; a new key means a new file and a
// fresh validation by the engines, so never change it without a reason. Read by
// the sender and its check only; no page imports it.
import { ORIGIN } from "./site";

export const INDEXNOW_KEY = "79bb3df5e83773b2f829efb5f459c76d";
/** The key file's path at the root of the host (IndexNow documentation, Option 1). */
export const KEY_PATH = `/${INDEXNOW_KEY}.txt`;
/** The key file's address, sent as keyLocation. */
export const KEY_LOCATION = `${ORIGIN}${KEY_PATH}`;
