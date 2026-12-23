# 2024 and 2025 WEC historical migration

- Reconcile official final classifications per round, including the Le Mans invitational entries and separately count the classified subset. Scope all writes to inactive 2024 and 2025 season IDs.
- P2 cars: annual entry lists for entrant details, classification union for all entries actually appearing, including LMP2. Identify naming aliases by car number and model, never infer a missing nationality.
- P3 results: finish order per class, flags and timing from final official classifications, points from official championship/points documents or leave unknown without inserting a false 0.
- P4 lineups: preserve per-round named crews, including replacements. P5: standings by class, season and driver compared to published finals.
- Prologues: final published calendars (not original schedules), separate test rows, no race round or points.
