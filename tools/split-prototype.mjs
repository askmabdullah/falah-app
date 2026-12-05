// One-off: splits the design prototype source (falah-handoff/prototype/source) into the
// production file layout. Run once; after that the files in css/ and js/ are edited by hand.
// Usage: node tools/split-prototype.mjs <path-to-prototype/source>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = process.argv[2];
const rd = f => fs.readFileSync(path.join(src, f), 'utf8');
const wr = (f, s) => { fs.writeFileSync(path.join(root, f), s); console.log('wrote', f, s.length); };

let html = rd('onboarding.html');

// 1. every <style> block, in order, becomes css/onboarding.css
const styles = [];
html = html.replace(/<style>([\s\S]*?)<\/style>\n?/g, (m, css) => { styles.push(css.trim()); return ''; });
wr('css/onboarding.css', '/* Falah onboarding + splash. From the design prototype; edit here. */\n' + styles.join('\n\n') + '\n');

// 2. the script
const sOpen = html.indexOf('<script>'), sClose = html.lastIndexOf('</script>');
let js = html.slice(sOpen + 8, sClose).trim();
html = html.slice(0, sOpen) + '<!--SCRIPTS-->\n' + html.slice(sClose + 9);
if (!js.startsWith('(function(){') || !js.endsWith('})();')) throw new Error('unexpected wrapper');
js = js.slice('(function(){'.length, -'})();'.length);
const cut = js.indexOf('/* start */');
let onb = js.slice(0, cut), boot = js.slice(cut);
onb = onb.replace('const LAND=__LAND__;\n', '');
wr('js/onboarding.js', '/* Falah onboarding: splash, 12 steps, three languages. From the design prototype. */\n\'use strict\';\n' + onb.trim() + '\n');
wr('js/boot.js', '/* Falah start-up: runs last. */\n\'use strict\';\n' + boot.trim() + '\n');

// 3. app layer
let app = rd('app.js').replace('const FX=__DATA__, FXCSS=__CSS__;\n', '');
wr('js/app.js', '\'use strict\';\n' + app.trim() + '\n');
wr('js/screens.js', '/* Every app screen\'s markup with exact inline styles (prototype data.json). */\nconst FX=' + rd('data.json').trim() + ';\n');
wr('js/land.js', '/* Globe land dots for the country step. */\nconst LAND=' + rd('land.json').trim() + ';\n');
wr('css/app.css', rd('app.css'));

// 4. html shell
html = html.replace('Play it again</button></div>\n</div>', 'Play it again</button></div>\n<div id="fx"></div>\n</div>');
wr('index.html', html);
