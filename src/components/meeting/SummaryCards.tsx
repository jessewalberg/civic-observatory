import { ExternalLink, MessageSquare } from "lucide-react";
import { normalizeTopics, TopicBadge } from "@/components/TopicBadge";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { VoteDisplay } from "@/components/VoteDisplay";
import { cn } from "@/lib/utils";

export function SectionSourceReference({
	sourceUrl,
}: {
	sourceUrl?: string | null;
}) {
	if (!sourceUrl) return null;
	return (
		<p className="mb-4 text-sm text-muted-foreground">
			Source context:{" "}
			<a
				href={sourceUrl}
				target="_blank"
				rel="noopener noreferrer"
				className="inline-flex items-center gap-1 text-primary hover:underline"
			>
				original public record
				<ExternalLink className="h-3 w-3" />
			</a>
		</p>
	);
}

interface DecisionCardProps {
	decision: {
		title: string;
		description: string;
		voteResult?: {
			yes: number;
			no: number;
			abstain: number;
			passed: boolean;
		};
		topics: string[];
		importance?: "high" | "medium" | "low";
	};
}

export function DecisionCard({ decision }: DecisionCardProps) {
	const importanceStyles = {
		high: "border-l-red-500",
		medium: "border-l-amber-500",
		low: "border-l-muted",
	};
	return (
		<Card
			className={cn(
				"border-l-4",
				decision.importance
					? importanceStyles[decision.importance]
					: "border-l-primary",
			)}
		>
			<div className="space-y-3">
				<div className="flex items-start justify-between gap-4">
					<h3 className="font-display text-lg font-semibold text-foreground">
						{decision.title}
					</h3>
					{decision.importance === "high" && (
						<Badge className="bg-red-500/10 text-red-500 flex-shrink-0">
							High Impact
						</Badge>
					)}
				</div>

				<p className="text-muted-foreground">{decision.description}</p>

				{decision.voteResult && (
					<VoteDisplay
						yea={decision.voteResult.yes}
						nay={decision.voteResult.no}
						abstain={decision.voteResult.abstain}
						size="sm"
					/>
				)}

				{decision.topics.length > 0 && (
					<div className="flex flex-wrap gap-1.5 pt-2">
						{normalizeTopics(decision.topics).map((topic) => (
							<TopicBadge key={topic} topic={topic} className="text-xs" />
						))}
					</div>
				)}
			</div>
		</Card>
	);
}

interface DiscussionTopicsProps {
	topics: Array<{
		topic: string;
		summary: string;
		category: string;
	}>;
}

export function DiscussionTopics({ topics }: DiscussionTopicsProps) {
	const grouped = topics.reduce(
		(acc, topic) => {
			const category = topic.category || "General";
			if (!acc[category]) {
				acc[category] = [];
			}
			acc[category].push(topic);
			return acc;
		},
		{} as Record<string, typeof topics>,
	);
	const categories = Object.keys(grouped).sort();
	return (
		<div className="space-y-6">
			{categories.map((category) => (
				<div key={category}>
					<h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-3">
						{category}
					</h3>
					<div className="space-y-3">
						{grouped[category].map((topic) => (
							<Card
								key={`${category}-${topic.topic}-${topic.summary}`}
								className="bg-surface/50"
							>
								<h4 className="font-medium text-foreground mb-1">
									{topic.topic}
								</h4>
								<p className="text-sm text-muted-foreground">{topic.summary}</p>
							</Card>
						))}
					</div>
				</div>
			))}
		</div>
	);
}

interface PublicCommentsCardProps {
	comments: {
		count: number;
		summary: string;
		themes: string[];
		sentiment?: "positive" | "negative" | "mixed" | "neutral";
	};
}

export function PublicCommentsCard({ comments }: PublicCommentsCardProps) {
	const sentimentStyles = {
		positive: "text-emerald-500",
		negative: "text-red-500",
		mixed: "text-amber-500",
		neutral: "text-muted-foreground",
	};
	return (
		<Card>
			<div className="space-y-4">
				<div className="flex items-center justify-between">
					<div className="flex items-center gap-2">
						<MessageSquare className="h-5 w-5 text-primary" />
						<span className="font-medium text-foreground">
							{comments.count} public comment{comments.count !== 1 ? "s" : ""}
						</span>
					</div>
					{comments.sentiment && (
						<span
							className={cn(
								"text-sm font-medium capitalize",
								sentimentStyles[comments.sentiment],
							)}
						>
							{comments.sentiment} sentiment
						</span>
					)}
				</div>

				<p className="text-muted-foreground">{comments.summary}</p>

				{comments.themes.length > 0 && (
					<div className="flex flex-wrap gap-2">
						<span className="text-sm text-muted-foreground">Key themes:</span>
						{comments.themes.map((theme) => (
							<Badge key={theme} variant="outline" className="text-xs">
								{theme}
							</Badge>
						))}
					</div>
				)}
			</div>
		</Card>
	);
}
