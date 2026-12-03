# Setting up the world.io Claude project

1. In Claude, create a project named **world.io**. Description: "My historical-tactics game (Cannae). Code in GitHub A8E1/world-io."
2. Paste `INSTRUCTIONS.md` into the project's instructions.
3. Upload `world-io-brief.md` as the project's only knowledge file. Don't upload source code: it would go stale the moment the repo changes.
4. Start each feature in a new chat in the project, for example:
   - "Add the cavalry recall order. Prototype first, then build it with checks and show me the screenshots."
   - "Playtest report: the center breaks too early on the crescent. Reproduce it, then propose a fix."
   - "Research Zama for battle II: sources, deployments, what the player decides. No code yet."
5. When a feature ships, ask Claude to update `world-io-brief.md` in the repo, then re-upload it to the project.

Coding from your terminal instead: Claude Code reads the repo's CLAUDE.md (which points to AGENTS.md), so it gets the same rules without the project.
