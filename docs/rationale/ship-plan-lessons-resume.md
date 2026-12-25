# ship-plan lessons-resume.md: rationale

Reasons moved here from ship-plan-phase-close.md with the rules (#187). Read when changing a rule, not when running the skill. "Step <n>" is a step of phase-close.md.

Why a lessons branch checked out in another worktree is worked on there: `git switch` refuses it (exit 128), and section 0, step 2 already works on an open run's checkout with `git -C` (#77). The rule goes by the refusal and the path in `git worktree list`, not by git's message, which differs by version ("already checked out at", newer "already used by worktree at"). Uncommitted changes there that the run did not make may be a person's, so nothing is touched. Cost: `git -C` prompts in a permission mode that prompts.

Why a resume at `Phase: 8` reads the lessons PR's state first: a run cut off between the merge and `Phase: done` would otherwise merge a merged PR again, or open a second one (#84).

Why a close-out that ends Done after another one appends `Lessons: new pass`: at `Phase: 8` the earlier close-out's `Lessons branch:`, `Lessons PR:` and `Upkeep:` lines read as this one's, so its new lessons could get no upkeep and no PR, and a second branch on the same day failed with `a branch named '…' already exists`, hence the `-2` (#77). A marker line, not deleting the old ones: ledger lines are a record. Only for Done: `Phase: 8` exists only with Done, so only there is a new close-out told from a resumed one.

Why upkeep is dispatched at most once per pass, and a cut-off one is neither rerun nor undone (`Upkeep: started`, `Upkeep: done`, #84): a rerun bumps `Seen` twice, and deletes an entry the first pass had just corrected, because it now carries `failed <date>`; under `Location: local` that loss is permanent. Undoing the half-done edits first (`git restore`) would discard edits a person made in the same checkout, and leaves a procedure already moved to an override file there twice. What a cut-off upkeep left undone costs little: a missed `Seen` bump or a log over budget for one more run.
