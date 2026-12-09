import { defineConfig } from 'vitest/config';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
export default defineConfig({
  root,
  cacheDir: path.join(root, 'test130/.vite130'),
  resolve: { alias: { '@': path.join(root, 'client/src'), '@shared': path.join(root, 'shared') } },
  test: { environment: 'node', include: ['test130/*.test.ts', 'client/src/components/workspace129.test.ts', 'client/src/components/navegacao121.test.ts', 'client/src/pages/ajuda121.test.ts', 'server/dashboard108.presentation.test.ts', 'server/dashboard108.profile.test.ts', 'server/authRole.test.ts', 'server/auth.logout.test.ts'], pool: 'forks', poolOptions: { forks: { singleFork: true } } },
});
