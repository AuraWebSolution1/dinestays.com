import type { ReactNode } from 'react';
import { Link } from 'react-router';
import heroImg from '@/assets/generated/hero-lobby.webp';
import { Logo } from '@/components/Header';

export function AuthLayout({ title, subtitle, children }: {title: string;subtitle?: string;children: ReactNode;}) {
  return (
    <div data-ev-id="ev_0fdb4a8013" className="grid min-h-screen bg-white lg:grid-cols-2">
			<div data-ev-id="ev_e89a8110ef" className="flex flex-col px-5 py-8 sm:px-10 lg:px-16">
				<Link data-ev-id="ev_29bb205551" to="/" aria-label="Zur Startseite" className="w-fit">
					<Logo />
				</Link>
				<main data-ev-id="ev_dd6d759a3d" className="flex flex-1 items-center py-12">
					<div data-ev-id="ev_2f49b4c0eb" className="mx-auto w-full max-w-md">
						<h1 data-ev-id="ev_421086ec33" className="font-heading text-3xl font-bold tracking-tight text-ink text-balance">{title}</h1>
						{subtitle && <p data-ev-id="ev_2fa2ef731f" className="mt-2 text-muted-foreground text-pretty">{subtitle}</p>}
						<div data-ev-id="ev_370a0dbb3b" className="mt-8">{children}</div>
					</div>
				</main>
			</div>
			<div data-ev-id="ev_d8ef0cbd4b" className="relative hidden lg:block">
				<img data-ev-id="ev_0cb202124d" src={heroImg} alt="" className="absolute inset-0 h-full w-full object-cover" />
				<div data-ev-id="ev_a3e396884e" className="absolute inset-0 bg-gradient-to-t from-primary/90 via-primary/30 to-transparent" />
				<div data-ev-id="ev_33ad776382" className="absolute inset-x-0 bottom-0 p-12 text-white">
					<p data-ev-id="ev_e91859fa32" className="max-w-md font-heading text-3xl font-bold leading-tight text-balance">
						Buchungen, Rechnungen und Gästekommunikation – an einem Ort.
					</p>
					<p data-ev-id="ev_15e09ee608" className="mt-3 max-w-md text-white/75">Getrennte Bereiche für Unternehmen und Gäste, sicher geschützt.</p>
				</div>
			</div>
		</div>);

}