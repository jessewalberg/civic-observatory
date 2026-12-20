import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { buildShareLinks } from "./shareLinks";

export function ShareDialogContent({
	shareUrl,
	copied,
	onCopyLink,
	shareLinks,
}: {
	shareUrl: string;
	copied: boolean;
	onCopyLink: () => Promise<void>;
	shareLinks: ReturnType<typeof buildShareLinks>;
}) {
	return (
		<DialogContent className="sm:max-w-md">
			<DialogHeader>
				<DialogTitle>Share this page</DialogTitle>
				<DialogDescription>
					Share this meeting summary with others.
				</DialogDescription>
			</DialogHeader>

			<div className="space-y-4 pt-4">
				{/* Copy link section */}
				<div className="flex items-center gap-2">
					<input
						type="text"
						value={shareUrl}
						readOnly
						className="flex-1 px-3 py-2 text-sm bg-muted rounded-md border border-border text-muted-foreground truncate"
					/>
					<Button
						variant="outline"
						size="sm"
						onClick={onCopyLink}
						className="flex-shrink-0"
					>
						{copied ? (
							<>
								<Check className="h-4 w-4 mr-1" />
								Copied
							</>
						) : (
							<>
								<Copy className="h-4 w-4 mr-1" />
								Copy
							</>
						)}
					</Button>
				</div>

				{/* Social share buttons */}
				<div className="flex items-center justify-center gap-2">
					{shareLinks.map((link) => (
						<a
							key={link.name}
							href={link.url}
							target="_blank"
							rel="noopener noreferrer"
							className={cn(
								"flex items-center justify-center w-12 h-12 rounded-full border border-border transition-colors",
								link.color,
							)}
							title={`Share on ${link.name}`}
						>
							<link.icon className="h-5 w-5" />
						</a>
					))}
				</div>
			</div>
		</DialogContent>
	);
}
