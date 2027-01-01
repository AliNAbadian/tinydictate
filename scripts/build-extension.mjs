import {build} from 'esbuild';await build({entryPoints:['src/background.ts','src/content.ts'],outdir:'dist',bundle:true,format:'iife',platform:'browser',target:'chrome116',minify:true});
