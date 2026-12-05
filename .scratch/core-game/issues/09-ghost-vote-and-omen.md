# 09: Ghost vote and Omen

**What to build:** Ghosts get their two remaining actions. A Ghost may add their single Ghost vote to any one Nomination; it is spent whether or not that Nomination leads to an Execution. During each Night, a Ghost who has not yet left an Omen gets a Night prompt to submit one word; the engine checks it (length, characters, blocklist) and allows resubmission within the prompt. The next morning's narration includes every accepted Omen word verbatim.

**Blocked by:** 05 (Night — Night prompts, Fog attack and morning news).

**Status:** ready-for-agent

- [x] Each Ghost can cast exactly one Ghost vote for the rest of the game; it counts toward the Execution total.
- [x] The Ghost vote is spent even if the Nomination does not lead to an Execution.
- [x] A Ghost gets an Omen prompt only until they have left one Omen.
- [x] Omens with more than one word, disallowed characters or blocklisted words are rejected with a reason and can be resubmitted.
- [x] The morning narration contains each accepted Omen word exactly as written.
- [ ] Both work in HU and EN rooms. (HU done; Omen checks accept both alphabets and block HU+EN words. EN texts wait for ticket 03.)
