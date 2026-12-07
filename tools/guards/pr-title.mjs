// pr-title: Conventional Commits. The title comes from the PR_TITLE env var.
import { finish } from './lib.mjs';

const title = process.env.PR_TITLE || '';
const good = /^(feat|fix|chore|docs|test|refactor)(\([a-z0-9-]+\))?: .+/.test(title);
finish('pr-title', good ? [] : [`PR title "${title}" must look like "type(scope): text" with type feat, fix, chore, docs, test or refactor`]);
