# B10 — Version management and release gates
2026-12-03 KST. Development only; production main unchanged.
- Add Node 22 regression runner discovering all *.test.mjs files; nonzero exit if any file fails or times out.
- GitHub Actions workflow runs syntax and regression checks on v2-development pushes and PRs to main/v2-development; read-only permission, no deploy step, no Firebase credentials or production writes. Branch protection is not configured by this commit; passing checks are not a technical merge lock unless repository settings enforce them.
- version.json is informational metadata, not a runtime switch or security guard.
- Development: use v2-development and A07 loopback sandbox. Before staging: emulator integration, historical save fixtures, browser smoke tests, full gameplay regression. Before production: approved PR, successful CI, verified backup/restore, compatibility and rollback rehearsal, no direct official rewards until trusted settlement. GitHub Pages production branch remains main; do not deploy from development branch.
- Rollback: identify prior known-good commit, revert code via reviewed commit; never blindly revert player save revisions or discard legitimate progress. If save incompatibility appears, suspend affected writes and investigate.
- Current B01–B09 work is foundation/partial implementation, not a release-ready build. CI execution must be verified separately; browser, emulator and performance gates remain open.
