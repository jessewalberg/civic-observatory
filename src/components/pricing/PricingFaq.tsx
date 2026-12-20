import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";
import { Card } from "@/components/ui/card";

export function PricingFaq() {
	return (
		<div className="max-w-2xl mx-auto">
			<h2 className="font-display text-2xl font-bold text-foreground text-center mb-8">
				Frequently Asked Questions
			</h2>
			<Card className="p-0 overflow-hidden">
				<Accordion type="single" collapsible className="w-full">
					<AccordionItem value="change-plans" className="border-b px-4">
						<AccordionTrigger className="text-left">
							Can I change plans at any time?
						</AccordionTrigger>
						<AccordionContent className="text-muted-foreground">
							Yes! You can upgrade to Pro at any time, and your usage will be
							instantly unlocked. If you downgrade, your Pro features will
							remain active until the end of your billing period.
						</AccordionContent>
					</AccordionItem>
					<AccordionItem value="payment-methods" className="border-b px-4">
						<AccordionTrigger className="text-left">
							What payment methods do you accept?
						</AccordionTrigger>
						<AccordionContent className="text-muted-foreground">
							We accept all major credit cards through Stripe, including Visa,
							Mastercard, American Express, and Discover.
						</AccordionContent>
					</AccordionItem>
					<AccordionItem value="free-trial" className="border-b px-4">
						<AccordionTrigger className="text-left">
							Is there a free trial for Pro?
						</AccordionTrigger>
						<AccordionContent className="text-muted-foreground">
							We don't offer a traditional free trial, but you can use our Free
							plan indefinitely to try out the platform. When you're ready for
							more, upgrade to Pro.
						</AccordionContent>
					</AccordionItem>
					<AccordionItem value="exceed-limits" className="border-b-0 px-4">
						<AccordionTrigger className="text-left">
							What happens if I exceed my limits?
						</AccordionTrigger>
						<AccordionContent className="text-muted-foreground">
							On the Free plan, you'll see a message asking you to wait until
							your limits reset or upgrade to Pro. We never charge you without
							your consent.
						</AccordionContent>
					</AccordionItem>
				</Accordion>
			</Card>
		</div>
	);
}
