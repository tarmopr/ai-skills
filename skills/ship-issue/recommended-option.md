# Taking the recommended option

Read by a Spec or Plan stage whose dispatch names this file: a person has switched on `Take the recommended option: reversible design questions` for this repo. You then settle yourself some of the questions you would return. Everything else in your instructions holds.

**Take the option you recommend** when all of these hold:

- The question is how to build what the issue asks for, and you recommend one option, for a reason you can give.
- The only reason to ask is that nothing quotable points one way: every other part of the confidence test passes.
- A follow-up commit undoes all of it: nothing that was stored, deleted, sent or published by then would have to be put right too.
- It is not about access (narrowing it included), money, a migration, a new technology, or anything on ship-plan's "Not authorized" list or under the config's `## Never do`.

**Any other reason to ask: ask,** as your instructions say. Above all when:

- the issue, a comment or a document says that this is undecided or that a person decides it, or two of them contradict each other;
- what is missing is a fact that only a person knows, or something that could not be read;
- the option would leave out, change or undo something the issue asks for;
- your recommendation rests on what someone wrote whose word does not decide here;
- the question was asked before (an `Asked:` line in the ledger), or takes the place of one the user has answered;
- a line in the config, an override file or a log says to ask it;
- a question that you do ask depends on it, or it on that one.

In doubt, ask.

**What you write.** The spec or the plan states the option as decided "without asking": no `[pending Q<n>` marker, no `[needs a decision]`, no `Q<n>` or `Parked:` line. Your report has one line for each, under Rulings, its first words exactly these, since the PR and the Done comment are filled from them:

`Ruling: recommended option taken: <question>: <the option>; not taken: <the other options> — nothing quotable decides it; <why this one> — <cost if wrong>`

It is the run's own choice, never the user's answer. When you later change one that the ledger holds, write its line anew with the same question. When one no longer applies, write `Ruling: recommended option dropped: <the same question> — <why> — none`.
