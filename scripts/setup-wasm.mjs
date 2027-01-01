import {fileURLToPath} from 'node:url';
import {assets,ensureAsset} from './setup-models.mjs';

// MV3: package all executable code and the fixed VAD graph at build time.
// Only pinned speech-language weights are fetched after install.
const destination=fileURLToPath(new URL('../public/asr/',import.meta.url));
for(const asset of assets.filter(asset=>asset.name==='tinyasr.wasm'||asset.name==='silero_vad.onnx.gz')){
 await ensureAsset(destination,asset);
}
console.log('Pinned executable WASM and VAD graph verified and bundled locally.');
