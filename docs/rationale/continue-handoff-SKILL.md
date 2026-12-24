# continue-handoff SKILL.md: rationale

Reasons moved out of skills/continue-handoff/SKILL.md to keep it short. Read when changing a rule, not when running the skill.

Why a ship run's handoff is marked pending again when the user has no answers yet: step 4 already marked it consumed, so no pending handoff would remain and the SessionStart hook would never offer the run again; the run itself cannot mark it, since `mark.mjs` is not in the ship skills' `allowed-tools` (#63 review).

Why also when the resumed run ends still waiting, or stops before its first step for any reason, and wrote no new handoff: it is the same loss, step 4 having consumed the only handoff that leads back to the run (#77). Not when its answer was applied, or the run is finished and waits for nothing: the handoff would lead to a run that no longer waits for it. A refused answer to a finished run still waits, so its handoff must be offered again (#138). Why a failed `mark.mjs` is told to the user: nothing else would offer the file again. Cost: an old handoff offered once more.

Why a **Waiting on the user** item that only says what the run waits for is not asked: with no question, long-waits.md step 5 puts "what the run waits for" under that heading, so a review or a merge was put to the user as a question (#77).

Why an applied answer wins over a refused seat (#132): the answer is in the run's ledger, and the handoff's `resume:` would ask for it again, so the handoff stays consumed. What is left to say is the command that only resumes the run. It stands before the hook's pause line, because the refusal's text ends the turn with that line.
