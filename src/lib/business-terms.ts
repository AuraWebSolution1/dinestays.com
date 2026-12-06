/** German wording per business type for the company area (Unternehmensbereich). */
export interface BusinessTerms {
	/** "Zimmer" / "Wohnung" */
	unit: string;
	/** "Zimmer" / "Wohnungen" */
	units: string;
	/** Article for the unit: "ein Zimmer" / "eine Wohnung" */
	unitWithArticle: string;
	/** "Unterkunft" / "Ferienwohnung" */
	property: string;
	/** "Hotelseite" / "Ferienwohnungsseite" */
	page: string;
}

const HOTEL: BusinessTerms = { unit: 'Zimmer', units: 'Zimmer', unitWithArticle: 'ein Zimmer', property: 'Unterkunft', page: 'Hotelseite' };
const APARTMENT: BusinessTerms = { unit: 'Wohnung', units: 'Wohnungen', unitWithArticle: 'eine Wohnung', property: 'Ferienwohnung', page: 'Ferienwohnungsseite' };
const RESTAURANT: BusinessTerms = { unit: 'Tisch', units: 'Tische', unitWithArticle: 'einen Tisch', property: 'Gasthaus', page: 'Gasthausseite' };
const CAFE: BusinessTerms = { unit: 'Tisch', units: 'Tische', unitWithArticle: 'einen Tisch', property: 'Café', page: 'Café-Seite' };

/** Gasthaus and Café share the table-reservation features. */
export const isDining = (businessType: string | null | undefined) => businessType === 'restaurant' || businessType === 'cafe';

export function termsFor(businessType: string | null | undefined): BusinessTerms {
	if (businessType === 'apartment') return APARTMENT;
	if (businessType === 'restaurant') return RESTAURANT;
	if (businessType === 'cafe') return CAFE;
	return HOTEL;
}
