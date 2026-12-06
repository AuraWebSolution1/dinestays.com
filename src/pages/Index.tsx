import { Header } from '@/components/Header';
import { Hero } from '@/components/Hero';
import { BrandingSection } from '@/components/BrandingSection';
import { BookingSection } from '@/components/BookingSection';
import { PaymentsSection } from '@/components/PaymentsSection';
import { ComplianceSection } from '@/components/ComplianceSection';
import { ProcessSection } from '@/components/ProcessSection';
import { FaqSection } from '@/components/FaqSection';
import { ContactSection } from '@/components/ContactSection';
import { PricingSection } from '@/components/PricingSection';
import { Footer } from '@/components/Footer';
import { PartnersSection } from '@/components/PartnersSection';
import { PlatformGuideSection } from '@/components/PlatformGuideSection';
import { PropertyTypesSection } from '@/components/PropertyTypesSection';

export default function Index() {
  return (
    <div data-ev-id="ev_537e75e36a" className="aura-dark min-h-screen bg-background font-sans text-ink antialiased">
			<Header />
			<main data-ev-id="ev_b3b78c98f5" id="main">
				<Hero />
				<PartnersSection />
				<PropertyTypesSection />
				<PlatformGuideSection />
        <BrandingSection />
				<BookingSection />
				<PaymentsSection />
				<ComplianceSection />
				<ProcessSection />
				<PricingSection />
				<FaqSection />
				<ContactSection />
			</main>
			<Footer />
		</div>);

}