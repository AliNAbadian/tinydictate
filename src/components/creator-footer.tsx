import {ArrowUpRight,Coffee} from 'lucide-react';

const profileLinks = [
  {label:'LinkedIn',href:'https://www.linkedin.com/in/alinagshriz/'},
  {label:'GitHub',href:'https://github.com/AliNAbadian'},
];

export function CreatorFooter() {
  return <footer role="contentinfo" className="mt-4 space-y-3 border-t border-hairline pt-4 pb-2">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-xs leading-4 text-secondary-text">Made by <span className="font-medium text-foreground">Ali N. Abadian</span></p>
      <nav aria-label="Creator profiles" className="flex gap-3 text-xs leading-4">
        {profileLinks.map(link=><a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-secondary-text underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">{link.label}<ArrowUpRight size={16} strokeWidth={1.5} aria-hidden="true"/></a>)}
      </nav>
    </div>
    <a href="https://www.coffeebede.com/zprey" target="_blank" rel="noopener noreferrer" className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-hairline bg-surface px-3 py-2 text-xs font-medium text-secondary-text transition-colors duration-150 hover:bg-raised hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
      <Coffee size={16} strokeWidth={1.5} aria-hidden="true"/> Support the creator · Coffee Bede <ArrowUpRight size={16} strokeWidth={1.5} aria-hidden="true"/>
    </a>
  </footer>;
}
