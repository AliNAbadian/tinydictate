import {ArrowUpRight,Coffee} from 'lucide-react';

const profileLinks = [
  {label:'LinkedIn',href:'https://www.linkedin.com/in/alinagshriz/'},
  {label:'GitHub',href:'https://github.com/AliNAbadian'},
];

export function CreatorFooter() {
  return <footer role="contentinfo" className="mt-5 space-y-3 border-t border-white/10 py-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-xs text-zinc-400">Made by <span className="font-semibold text-zinc-100">Ali N. Abadian</span></p>
      <nav aria-label="Creator profiles" className="flex gap-3 text-xs">
        {profileLinks.map(link=><a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 text-zinc-300 underline-offset-4 hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">{link.label}<ArrowUpRight size={11} aria-hidden="true"/></a>)}
      </nav>
    </div>
    <a href="https://www.coffeebede.com/zprey" target="_blank" rel="noopener noreferrer" className="flex w-full items-center justify-center gap-2 rounded-xl border border-primary/25 bg-primary/10 px-3 py-2.5 text-xs font-medium text-primary hover:bg-primary/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
      <Coffee size={17} aria-hidden="true"/> Support the creator · Coffee Bede <ArrowUpRight size={13} aria-hidden="true"/>
    </a>
  </footer>;
}
