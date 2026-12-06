import { useState } from 'react';
import type { Tables, TablesUpdate } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';

type Property = Tables<'properties'>;

/** Shared save logic for the company settings panels. */
export function usePropertySave(property: Property, onSaved: (p: Property) => void) {
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [saved, setSaved] = useState(false);

	async function save(payload: TablesUpdate<'properties'>) {
		if (!supabase) return false;
		setBusy(true);
		setError(null);
		setSaved(false);
		const { data, error: err } = await supabase
			.from('properties')
			.update(payload)
			.eq('id', property.id)
			.eq('owner_id', property.owner_id)
			.select()
			.single();
		setBusy(false);
		if (err) {
			setError(err.message);
			return false;
		}
		if (data) onSaved(data);
		setSaved(true);
		return true;
	}

	return { save, busy, error, setError, saved, setSaved };
}
