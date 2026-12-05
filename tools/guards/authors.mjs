// guard-authors: Vercel free-plan rule. One personal author, no co-authors, no session trailers.
import { gitLines, git, finish } from './lib.mjs';

const base = process.env.BASE_SHA;
const range = base ? [`${base}..HEAD`] : ['-n', '20', 'HEAD'];
const bad = [];
for (const h of gitLines(['rev-list', ...range])) {
  const email = git(['show', '-s', '--format=%ae', h]).trim();
  const msg = git(['show', '-s', '--format=%B', h]);
  const why = [];
  if (email !== 'askmabdullah@users.noreply.github.com' && !email.endsWith('+askmabdullah@users.noreply.github.com')) why.push(`author email "${email}"`);
  if (/^co-authored-by:/im.test(msg)) why.push('Co-authored-by line');
  if (msg.includes('Claude-Session:')) why.push('Claude-Session line');
  if (why.length) bad.push(`${h.slice(0, 10)}: ${why.join(', ')}`);
}
finish('authors', bad);
