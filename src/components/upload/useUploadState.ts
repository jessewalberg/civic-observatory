import { useId, useRef, useState } from "react";
import { useCommand, useRead } from "@/lib/data";
import { api } from "../../../server/api";
import type { MeetingType } from "./uploadTypes";

export function useUploadState() {
	const formId = useId();
	// Form state
	const [municipalityId, setMunicipalityId] = useState<string>("");
	const [title, setTitle] = useState("");
	const [meetingType, setMeetingType] = useState<MeetingType | "">("");
	const [meetingDate, setMeetingDate] = useState("");
	const [content, setContent] = useState("");
	const [file, setFile] = useState<File | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [uploadMode, setUploadMode] = useState<"file" | "paste">("file");
	const [uploadProgress, setUploadProgress] = useState(0);
	const [uploadStatus, setUploadStatus] = useState<
		"idle" | "uploading" | "processing" | "complete"
	>("idle");
	const fileInputRef = useRef<HTMLInputElement>(null);
	// Queries
	const municipalities = useRead(api.functions.municipalities.queries.list, {
		activeOnly: true,
	});
	const usageCheck = useRead(api.functions.usage.queries.checkLimit, {
		action: "meeting_upload",
	});
	// Mutations
	const createMeeting = useCommand(api.functions.meetings.mutations.create);
	const getUploadUrl = useCommand(api.functions.storage.mutations.uploadUrl);
	return {
		formId,
		municipalityId,
		setMunicipalityId,
		title,
		setTitle,
		meetingType,
		setMeetingType,
		meetingDate,
		setMeetingDate,
		content,
		setContent,
		file,
		setFile,
		isSubmitting,
		setIsSubmitting,
		uploadMode,
		setUploadMode,
		uploadProgress,
		setUploadProgress,
		uploadStatus,
		setUploadStatus,
		fileInputRef,
		municipalities,
		usageCheck,
		createMeeting,
		getUploadUrl,
	};
}
