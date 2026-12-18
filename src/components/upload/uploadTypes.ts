import type { meetingTypes } from "./uploadConstants";

export type MeetingType = (typeof meetingTypes)[number]["value"];
