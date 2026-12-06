export function safeRedirect(value: string | null): string | null {
	if (!value) return null;
	if (!value.startsWith('/') || value.startsWith('//')) return null;
	return value;
}

export function translateAuthError(message?: string): string {
	if (!message) return 'Es ist ein Fehler aufgetreten. Bitte versuchen Sie es erneut.';
	const m = message.toLowerCase();
	if (m.includes('invalid login credentials')) return 'E-Mail oder Passwort ist falsch.';
	if (m.includes('email not confirmed')) return 'Bitte bestätigen Sie zuerst Ihre E-Mail-Adresse über den Link in Ihrem Postfach.';
	if (m.includes('already registered')) return 'Für diese E-Mail-Adresse existiert bereits ein Konto.';
	if (m.includes('password should be at least')) return 'Das Passwort muss mindestens 6 Zeichen lang sein.';
	if (m.includes('rate limit')) return 'Zu viele Versuche. Bitte warten Sie einen Moment.';
	if (m.includes('database not connected')) return 'Die Datenbank ist nicht verbunden.';
	return message;
}
