import { Check, Share2 } from "lucide-react";
import { useState } from "react";
import { ShareDialogContent } from "@/components/share/ShareDialogContent";
import { buildShareLinks } from "@/components/share/shareLinks";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { copyTextToClipboard } from "@/lib/clipboard";

interface ShareButtonProps {
	title: string;
	description?: string;
	url?: string;
	className?: string;
	variant?: "default" | "outline" | "ghost";
	size?: "default" | "sm" | "lg" | "icon";
}
export function ShareButton({
	title,
	description,
	url,
	className,
	variant = "outline",
	size = "sm",
}: ShareButtonProps) {
	const [copied, setCopied] = useState(false);
	const [open, setOpen] = useState(false);
	const shareUrl =
		url || (typeof window !== "undefined" ? window.location.href : "");
	const shareText = description || title;
	const handleNativeShare = async () => {
		if (navigator.share) {
			try {
				await navigator.share({
					title,
					text: shareText,
					url: shareUrl,
				});
			} catch (err) {
				// User cancelled or share failed, open dialog instead
				if ((err as Error).name !== "AbortError") {
					setOpen(true);
				}
			}
		} else {
			// No native share, open dialog
			setOpen(true);
		}
	};
	const handleCopyLink = async () => {
		await copyTextToClipboard(shareUrl);
		setCopied(true);
		setTimeout(() => setCopied(false), 2000);
	};
	const shareLinks = buildShareLinks(title, shareText, shareUrl);
	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<Button
				variant={variant}
				size={size}
				onClick={handleNativeShare}
				className={className}
			>
				{copied ? (
					<>
						<Check className="h-4 w-4 mr-2" />
						Copied!
					</>
				) : (
					<>
						<Share2 className="h-4 w-4 mr-2" />
						Share
					</>
				)}
			</Button>

			<ShareDialogContent
				shareUrl={shareUrl}
				copied={copied}
				onCopyLink={handleCopyLink}
				shareLinks={shareLinks}
			/>
		</Dialog>
	);
}
