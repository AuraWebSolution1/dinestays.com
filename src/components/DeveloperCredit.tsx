export function DeveloperCredit({ light = false, className = '' }: {light?: boolean;className?: string;}) {
  return (
    <p data-ev-id="ev_145269c47c" className={`text-xs ${light ? 'text-white/55' : 'text-muted-foreground'} ${className}`}>
			Website & Buchungssystem entwickelt von{' '}
			<a data-ev-id="ev_eefbf26a28"
      href="https://auraweb-solution.de"
      target="_blank"
      rel="noopener"
      className={`font-semibold underline-offset-2 hover:underline ${light ? 'text-white' : 'text-primary'}`}>
        
				AuraWeb Solution
			</a>
		</p>);

}