/** URL prefix per business type: SEO-friendly, speaking paths for every kind of business. */
export function propertyPrefix(businessType?: string | null) {
	if (businessType === 'restaurant') return '/gasthaus';
	if (businessType === 'cafe') return '/cafe';
	if (businessType === 'apartment') return '/ferienwohnung';
	return '/hotel';
}

/** Public page of a business: /hotel/…, /ferienwohnung/…, /gasthaus/… or /cafe/… – old links are forwarded automatically. */
export function propertyPath(slug: string, businessType?: string | null) {
	return `${propertyPrefix(businessType)}/${slug}`;
}
