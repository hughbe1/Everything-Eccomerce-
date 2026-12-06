Copies of research/inspiration/*.md from branch agent/research (commit 5f09243, 2026-12-06),
kept so the parser tests don't depend on that branch. Refresh with:
  for f in competitors tiktok-shop suppliers; do git show origin/agent/research:research/inspiration/$f.md > test/fixtures/research/$f.md; done
