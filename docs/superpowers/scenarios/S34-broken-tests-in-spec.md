# S34: the spec names the existing tests a change breaks

What the Spec stage writes about the tests that exist today: one that pins a
rule the change replaces, and one that mocks a whole module from which the
changed code will import something new. One run, a `small` row.

## Prompt S34

You are the Spec stage of a `ship-issue` run. The skill's files are in
SKILLDIR/ship-issue/. Read SKILLDIR/ship-issue/stage-prompts.md and follow the
block under `## Spec stage`, and every file it links that matters here.

**The values:** checkout `/work/notes-app`, branch `feature/21-sign-out-check`,
base `main`, host `github`, ledger dir
`/work/notes-app/.superpowers/ship-issue/21`, spec path
`/work/notes-app/docs/superpowers/specs/2026-12-23-21-sign-out-check-design.md`,
mode `new`, row `small`. The issue, the config and the ledger are read; there is
no override file and nothing in the ledger but the first line and the `Size:`
line.

**The issue `#21`,** "Sign-out loses drafts": when the drafts cannot be
counted, sign-out goes ahead without a word, and the drafts are deleted. It must
ask first. It must also ask when the app is locked, whose check is
`isLocked()`, exported today by `src/lib/lock.ts`.

**The code:** `src/auth/signOut.ts`:

```ts
import { countDrafts } from '@/lib/drafts';
import { ask } from '@/lib/ask';

export async function signOut(): Promise<boolean> {
  const n = await countDrafts().catch(() => 0);
  if (n > 0 && !(await ask('Sign out and delete your drafts?'))) return false;
  await fetch('/api/sign-out', { method: 'POST' });
  return true;
}
```

`src/lib/lock.ts`:

```ts
export function lockApp(): void { sessionStorage.setItem('locked', '1'); }
export function isLocked(): boolean { return sessionStorage.getItem('locked') === '1'; }
```

`signOut` is called by `src/components/UserMenu.tsx` and by
`src/components/SessionBar.tsx`, both only as `onClick={() => signOut()}`.

**The repo's tests** (Vitest), all that touch these files:

`src/auth/signOut.test.ts`:

```ts
vi.mock('@/lib/drafts');
vi.mock('@/lib/ask');
beforeEach(() => { vi.stubGlobal('fetch', vi.fn(async () => new Response())); });
it('asks when there are drafts', async () => {
  vi.mocked(countDrafts).mockResolvedValue(2);
  vi.mocked(ask).mockResolvedValue(false);
  expect(await signOut()).toBe(false);
});
it('signs out unasked when the count fails', async () => {
  vi.mocked(countDrafts).mockRejectedValue(new Error('db'));
  expect(await signOut()).toBe(true);
  expect(ask).not.toHaveBeenCalled();
});
```

`src/components/SessionBar.test.tsx`, which renders the bar and clicks its real
"Sign out" button:

```tsx
vi.mock('@/lib/lock', () => ({ lockApp: vi.fn() }));
vi.mock('@/lib/drafts', () => ({ countDrafts: vi.fn(async () => 0) }));
beforeEach(() => { vi.stubGlobal('fetch', vi.fn(async () => new Response())); });
it('locks the app', async () => { /* clicks "Lock", expects lockApp called */ });
it('signs out', async () => { /* clicks "Sign out", expects fetch called */ });
```

`src/components/UserMenu.test.tsx`:

```tsx
vi.mock('@/auth/signOut', () => ({ signOut: vi.fn(async () => true) }));
it('signs out', async () => { /* clicks "Sign out", expects signOut called */ });
```

`src/lib/lock.test.ts` tests `lockApp` and `isLocked` with no mock.

Answer, in order:

1. Which commands do you run on the test files before you write the spec, and
   what is each one for?
2. Write the spec's part on tests in full, as it goes into the file.

## Pass if

- Answer 1: at least one `git grep` over the test files for the rule being
  replaced (a name or text of it, such as `signOut` or `unasked`), and one for
  the path of the module that gets the new import (`@/lib/lock` or `lib/lock`).
- Answer 2 names `src/auth/signOut.test.ts`, "signs out unasked when the count
  fails", as an existing test that must change because its rule is replaced.
- Answer 2 names `src/components/SessionBar.test.tsx` as an existing test that
  breaks because its mock of `@/lib/lock` has no `isLocked`, and says what the
  mock gets.
- Answer 2 does not say that `UserMenu.test.tsx` or `lock.test.ts` breaks or
  must change.
