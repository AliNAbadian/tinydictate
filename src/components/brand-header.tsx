import {AudioLines} from 'lucide-react';

export function BrandHeader() {
  return (
    <header className="flex items-center gap-3 border-b border-hairline pb-4">
      <div className="grid size-9 shrink-0 place-items-center rounded-lg border border-hairline bg-surface text-foreground">
        <AudioLines size={18} strokeWidth={1.5} aria-hidden="true" />
      </div>
      <div>
        <h1 className="text-base font-medium leading-5">TinyDictate</h1>
        <p className="text-xs leading-4 text-secondary-text">On-device dictation</p>
      </div>
    </header>
  );
}
