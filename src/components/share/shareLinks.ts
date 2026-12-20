import { Facebook, Linkedin, Mail, Twitter } from "lucide-react";

export function buildShareLinks(
	title: string,
	shareText: string,
	shareUrl: string,
) {
	return [
		{
			name: "Twitter",
			icon: Twitter,
			url: `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(shareUrl)}`,
			color: "hover:bg-[#1DA1F2]/10 hover:text-[#1DA1F2]",
		},
		{
			name: "Facebook",
			icon: Facebook,
			url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
			color: "hover:bg-[#4267B2]/10 hover:text-[#4267B2]",
		},
		{
			name: "LinkedIn",
			icon: Linkedin,
			url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
			color: "hover:bg-[#0A66C2]/10 hover:text-[#0A66C2]",
		},
		{
			name: "Email",
			icon: Mail,
			url: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${shareText}\n\n${shareUrl}`)}`,
			color: "hover:bg-primary/10 hover:text-primary",
		},
	];
}
