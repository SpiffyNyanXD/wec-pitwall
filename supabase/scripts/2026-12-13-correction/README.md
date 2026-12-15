# Supabase snapshot before the 2026 data correction (13 Dec 2026)

Captured 2026-12-13 16:54 IST, before any write, from the `wec-pitwall` project
(`anwseucontumcwncsqnf`) through the REST API.

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:d57b9482083fd159cd39fc1dc60ce5f1176bf08096d8e731e37aca08ae51f297 -->

The table exports that backed this correction are not kept in the repository; the
scripts below are the part that is load-bearing. The JSON exports were captured from
commit `249fefd` (before correction).
`supabase_restore.sql` restores the 2026 cars, drivers, race results and changed race fields
from that capture. `supabase_fix.sql` applies the revised correction to this baseline.

`post-correction/` (not in the repository) held the later verification exports from `c61c544`, before this
revision restored eight Le Mans guest entries. Its 280 results cover season entrants only.
The revised correction keeps all 43 Hypercar and LMGT3 entries at Le Mans, with zero
championship points for guests. LMP2 is covered in the app; the database schema only
accepts Hypercar and LMGT3.

The account exports are excluded. `driver_profiles.json` and `favorite_teams.json`
are outside the rollback and are not used by either script.


<!-- /coderabbit-ai-generated:v1 -->