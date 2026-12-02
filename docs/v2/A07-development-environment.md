# A07 — Development environment and release isolation
2026-12-03 KST. Production main remains untouched. Development branch: v2-development.

## Isolated local UI sandbox
Requires Node.js 22 (existing functions runtime also specifies 22).
```sh
git clone https://github.com/jyhome1228-cyber/elevos.git
cd elevos
git switch v2-development
node tools/dev/server.mjs
```
Open http://127.0.0.1:4173/home.html. Stop with Ctrl+C.
Server binds only to 127.0.0.1, validates Host, replaces firebase-config.js with an empty frozen configuration, disallows external connect-src and prevents framing/form submission to external sites. Browser storage is isolated from elevos.co.kr by origin. Never open the branch via file:// or generic static hosting: original Firebase config is production. Do not enter real credentials into sandbox. External image/font assets may still load; external module imports are limited to gstatic. Some UI resources may be blocked. This is UI/engine sandbox, not an authentication emulator. Existing login/onboarding may block gameplay until synthetic practice entry is built. Do not bypass production auth.

## Firebase test environment (pending)
Use explicit demo-elevos-v2 project ID and local Auth/Firestore/Functions emulators. Before enabling, audit every Firebase SDK initialization across public pages, cloud-save.js, public-auth.js, admin and callable modules; connect each SDK to loopback before any read/write. Reject production project IDs in dev mode and refuse fallback when emulator unavailable. Keep synthetic fixtures and unique test storage namespace; never import production account exports. Verify rules with unauthorized/cross-UID tests, backup restore, conflicting revisions and idempotent settlement. Emulator setup/config, synthetic accounts and test execution are not completed in A07. No deploy commands or remote Firebase resources created.

## Release gates
Keep main production site unchanged until integration tests, backup/restore rehearsal, compatibility verification and approved merge. Record commit and rollback plan; disable direct official rewards until trusted settlement is implemented. Preview deployments must fail closed or use isolated backend; branch separation alone is insufficient.

## Status
Branch and sandbox source committed. Runtime smoke tests, full authenticated emulator, synthetic data and CI pending. A07 foundation delivered; B series can proceed with static refactoring and standalone pure logic tests, but account integration requires emulator gate.
