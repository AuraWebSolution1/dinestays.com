import { useEffect, useState } from 'react';
import { EmbedWidgetPanel } from '@/components/operator/EmbedWidgetPanel';
import { HeroImagesPanel } from '@/components/operator/HeroImagesPanel';
import { Activity, BadgeCheck, Building2, Code2, Coins, Globe, ImageIcon, KeyRound, LifeBuoy, Mail, ScrollText, ShieldAlert, ShoppingCart, Scale, Tags, Users } from 'lucide-react';
import { PricingPlansPanel } from '@/components/operator/PricingPlansPanel';
import { RolesPanel } from '@/components/operator/RolesPanel';
import { useAuth } from '@/contexts/AuthContext';
import { PaymentMonitorPanel } from '@/components/operator/PaymentMonitorPanel';
import { FraudPanel } from '@/components/operator/FraudPanel';
import { SupportTicketsPanel } from '@/components/operator/SupportTicketsPanel';
import { PaymentsOverview } from '@/components/operator/PaymentsOverview';
import { CompaniesPanel } from '@/components/operator/CompaniesPanel';
import { DomainSalesPanel } from '@/components/operator/DomainSalesPanel';
import { LegalPagesPanel } from '@/components/operator/LegalPagesPanel';
import { AuditLogPanel } from '@/components/operator/AuditLogPanel';
import { VerificationRequests } from '@/components/operator/VerificationRequests';
import { supabase } from '@/integrations/supabase/client';
import { AppShell, type ShellTab } from '@/components/AppShell';
import { ErrorNote, FullPageSpinner } from '@/components/ui-bits';
import { HotelsOverview } from '@/components/operator/HotelsOverview';
import { DomainRequests } from '@/components/operator/DomainRequests';
import { SenderApprovals } from '@/components/operator/SenderApprovals';
import type { OperatorPanelProps, Property } from '@/components/operator/types';
import { useDocumentTitle } from '@/hooks/use-document-title';

type Tab = 'hotels' | 'freigaben' | 'domains' | 'senders' | 'unternehmen' | 'domainverkauf' | 'rechtsseiten' | 'protokoll' | 'zahlungen' | 'zahlungsmonitor' | 'betrugsschutz' | 'support' | 'rollen' | 'preisplaene' | 'einbinden' | 'hero';

const STAFF_TABS: Record<string, Tab[]> = { support: ['support'], accounting: ['zahlungen', 'zahlungsmonitor'] };

export default function OperatorDashboard() {
  useDocumentTitle('Plattformbetreiber – DineStays');
  const { isOperator, staffRole } = useAuth();
  const allowed: Tab[] | null = isOperator ? null : STAFF_TABS[staffRole ?? ''] ?? [];
  const [tab, setTab] = useState<Tab>(allowed?.[0] ?? 'hotels');
  const [properties, setProperties] = useState<Property[]>([]);
  const [owners, setOwners] = useState<OperatorPanelProps['owners']>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    const db = supabase;
    (async () => {
      const { data, error: err } = await db.from('properties').select('*').order('created_at', { ascending: false });
      if (err) setError(err.message);
      const list = data ?? [];
      setProperties(list);
      const ids = Array.from(new Set(list.map((p) => p.owner_id)));
      if (ids.length) {
        const { data: profiles } = await db.from('profiles').select('id, email, full_name').in('id', ids);
        setOwners(Object.fromEntries((profiles ?? []).map((p) => [p.id, { email: p.email, full_name: p.full_name }])));
      }
      setLoading(false);
    })();
  }, []);

  if (loading) return <FullPageSpinner />;

  const openDomains = properties.filter((p) => p.domain_status === 'requested' || p.domain_status === 'error').length;
  const openReviews = properties.filter((p) => p.verification_status === 'submitted').length;
  const openSenders = properties.filter((p) => p.sender_email && !p.sender_verified).length;
  const allTabs: ShellTab<Tab>[] = [
  { id: 'hotels', label: 'Alle Hotels', icon: Building2 },
  { id: 'freigaben', label: 'Freigaben', icon: BadgeCheck, badge: openReviews || undefined },
  { id: 'domains', label: 'Domains', icon: Globe, badge: openDomains || undefined },
  { id: 'senders', label: 'Absender', icon: Mail, badge: openSenders || undefined },
  { id: 'domainverkauf', label: 'Domainverkauf', icon: ShoppingCart },
  { id: 'zahlungen', label: 'Zahlungen & Provision', icon: Coins },
  { id: 'zahlungsmonitor', label: 'Zahlungsanbindungen', icon: Activity },
  { id: 'betrugsschutz', label: 'Betrugsschutz', icon: ShieldAlert },
  { id: 'support', label: 'Support-Tickets', icon: LifeBuoy },
  { id: 'unternehmen', label: 'Unternehmen & Sperren', icon: Users },
  { id: 'preisplaene', label: 'Preispläne', icon: Tags },
  { id: 'einbinden', label: 'Buchungsmaske einbinden', icon: Code2 },
  { id: 'hero', label: 'Hero-Hintergründe', icon: ImageIcon },
  { id: 'rechtsseiten', label: 'Rechtsseiten', icon: Scale },
  { id: 'protokoll', label: 'Protokoll', icon: ScrollText },
  { id: 'rollen', label: 'Rollen', icon: KeyRound }];
  const tabs = allowed ? allTabs.filter((t) => allowed.includes(t.id)) : allTabs;


  const onUpdated = (p: Property) => setProperties((list) => list.map((x) => x.id === p.id ? p : x));
  const props: OperatorPanelProps = { properties, owners, onUpdated, readOnly: !isOperator };

  return (
    <AppShell<Tab> areaLabel="Plattformbetreiber" title="DineStays Betreiber-Bereich" subtitle={<span data-ev-id="ev_3aedb5b77e" className="text-sm text-muted-foreground">Hotels und Gasthäuser verwalten, Zahlungen überwachen, Betrug verhindern</span>} tabs={tabs} active={tab} onTab={setTab}>
			<div data-ev-id="ev_8a6f3648d2" className="flex flex-col gap-4">
				<ErrorNote message={error} />
				{tab === 'hotels' && <HotelsOverview {...props} />}
				{tab === 'freigaben' && <VerificationRequests {...props} />}
				{tab === 'domains' && <DomainRequests {...props} />}
				{tab === 'senders' && <SenderApprovals {...props} />}
				{tab === 'domainverkauf' && <DomainSalesPanel {...props} />}
				{tab === 'zahlungen' && <PaymentsOverview {...props} />}
				{tab === 'zahlungsmonitor' && <PaymentMonitorPanel {...props} />}
				{tab === 'betrugsschutz' && <FraudPanel {...props} />}
				{tab === 'support' && <SupportTicketsPanel {...props} />}
				{tab === 'unternehmen' &&
        <CompaniesPanel
          properties={properties}
          onPropertiesChanged={(ownerId, suspended) => setProperties((list) => list.map((p) => p.owner_id === ownerId ? { ...p, suspended } : p))} />
        }
				{tab === 'preisplaene' && isOperator && <PricingPlansPanel />}
				{tab === 'einbinden' && <EmbedWidgetPanel />}
				{tab === 'hero' && <HeroImagesPanel readOnly={!isOperator} />}
				{tab === 'rechtsseiten' && <LegalPagesPanel />}
				{tab === 'protokoll' && <AuditLogPanel />}
				{tab === 'rollen' && isOperator && <RolesPanel />}
			</div>
		</AppShell>);

}