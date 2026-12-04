---
name: start-game
description: Start a Spoon City session. Installs or updates the game's review skill (game-review) from hymaia/spoon-city-game, checks the player's setup, and points to the HQ page with today's exercises. Use at the start of every training session, or when the player says "start game", "on commence", "nouvelle session", "mets le jeu à jour".
---

# Start game

Run this at the start of every session, from the root of the player's TheSpoon repository (`the-spoon-<name>`). Speak French to the player, short sentences.

## 1. Install or update the review skill

```bash
npx -y skills add hymaia/spoon-city-game --skill game-review --agent '*' -y
```

The same command installs the skill the first time and brings it up to date afterwards. It writes `.agents/skills/game-review`, links for each agent (`.claude/skills/game-review`, …) and `skills-lock.json`: all ignored by git.

The game lives in a private repository. If the command cannot read `hymaia/spoon-city-game`, check `gh auth status` and that the player is a member of the Hymaia GitHub organisation, then tell them to ask the trainer. Do not try another source.

Then check that nothing of the game shows up in `git status --short`. If something does, tell the trainer and do not commit it.

## 2. Check the setup

- `gh auth status`: signed in.
- `git remote get-url origin`: the player's own repository in `thespoon-reloaded-org`.
- `git fetch origin` then `git status -sb`: say whether `main` is behind `origin/main`. Do not switch branches or pull on their behalf: the exercises say when to do it.

## 3. Point to today's exercises

The exercises are on the HQ page, not in the repository: https://artifacts.hymalab.com/hymaia-product-builders/spoon-city-hq/

End with one line: the HQ link, and « Quand un niveau est fini : `/game-review <niveau>` ».

If `game-review` was installed for the first time in this session, say that Claude Code may need a restart to see it.
