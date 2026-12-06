import { BusFront, Plane, Ticket, TrainFront, TramFront, CarTaxiFront, Link2 } from 'lucide-react';

export type TransitKind = 'bus' | 'train' | 'tram' | 'airport' | 'shuttle' | 'ticket' | 'other';

export const TRANSIT_KINDS: {id: TransitKind;label: string;icon: typeof BusFront;}[] = [
{ id: 'bus', label: 'Bushaltestelle', icon: BusFront },
{ id: 'train', label: 'Bahnhof', icon: TrainFront },
{ id: 'tram', label: 'Tram / U-Bahn', icon: TramFront },
{ id: 'airport', label: 'Flughafen', icon: Plane },
{ id: 'shuttle', label: 'Shuttle / Rufbus', icon: CarTaxiFront },
{ id: 'ticket', label: 'Tickets & Gästekarte', icon: Ticket },
{ id: 'other', label: 'Sonstiger Link', icon: Link2 }];


export const transitKind = (id: string) => TRANSIT_KINDS.find((k) => k.id === id) ?? TRANSIT_KINDS[TRANSIT_KINDS.length - 1];

/** Public-transport route from the guest's current location to the property (opens on click only). */
export const transitRouteUrl = (lat: number, lng: number) =>
`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=transit`;

/** Quick links to common timetable planners that hosts can use as a template. */
export const PLANNER_TEMPLATES: {label: string;url: string;}[] = [
{ label: 'DB Fahrplanauskunft', url: 'https://www.bahn.de/' },
{ label: 'ÖBB Scotty', url: 'https://fahrplan.oebb.at/' },
{ label: 'SBB Fahrplan', url: 'https://www.sbb.ch/' },
{ label: 'Südtirolmobil', url: 'https://www.suedtirolmobil.info/' }];


export const isHttps = (u: string) => /^https:\/\/[^\s]+$/i.test(u);
