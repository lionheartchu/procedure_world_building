# Procedural generators: inputs, operations, outputs

The full version of the booklet's table (p6). Every value below is read from the code cited.
- **Seeded ranges:** a range such as `[0.34, 0.42]` is a range a seed draws from, so a different seed gives a
  different body by the same rule.
- **Authored values:** a single value is set by hand.

| Generator | Inputs | Operation | Output |
|---|---|---|---|
| **Sheet solver** (Study 28K, genome B; the same solver grows the gathering tissue's body in ahab12) | the tissue between veins grows 34–42% more than the veins along its course; one side 16–24% more; its young end 55–70% wider; 2–3 growth centres growing 34–44% more; bending 1 in the veins, 0.8 in the tissue; a little weight (0.0001) | position-based dynamics: rest lengths lengthen every 8 of 320 steps (6 iterations each); particles keep 0.07 m from the rest of the sheet (self-contact) and rest on the ground with friction 0.9 | where tissue outgrows its veins, the sheet buckles into folds and lobes |
| **Surface nets** (Study 28H, 04C′; the 04 forms in ahab9 via 28J, the same geometry seed for seed) | 3–4 bodies under a core and 4–6 young ones further out (radii 0.24–0.42 m); a span 1.9–2.5 m high, a second at a 0.65 chance; 1–2 openings in young bodies (0.42–0.6 of their size); a 0.026 m shell | bodies, spans and openings sum into one distance field; surface nets meshes it with one vertex per 0.03 m cell | one porous shell: a dense core, high spans, open young growth |
| **Analytic geometry** (Study 28K, genome G5; the 02 forms in ahab9) | a course 8.4–9.6 m long, turning 40–70° and twisting 200–300°; a gathering profile along it (a main gathering at 30–42% of its length, a lesser one at 64–74%); a back ply 1.03× its margins' span where taut, 1.38–1.52× where full | no simulation: each cross-section's bow is solved directly as an arc from that ratio | plies enclosing a cup, deepest where the profile gathers |

**What is authored and what is not.** G5's gathering profile describes where matter would gather along the form. It is
an authored, seeded profile, not a reading of the simulation. The seeds 28, 7 and 101 in the booklet change the draws,
never the rule.

**Code**
- **Sheet solver:**
  - `react-app/src/lib/sheetSolver.js`: `createSheet`, `solveSheet`.
  - `react-app/src/lib/morphologyGrown.js`: genome `grownB` and its `solveSheet` call.
- **Surface nets:**
  - `react-app/src/lib/morphologyMembrane.js`: genome `SPAN`, 04C′.
  - `react-app/src/lib/isosurface.js`: `surfaceNets`.
- **Analytic geometry:** `react-app/src/lib/morphologyGrown.js`, genome `grownG5` and `enclosing()`.
- **Where ahab9 takes them:** `react-app/src/lib/habitat.js`, M4: "04 as Study 28J's 04C′ … 02 as Study 28K's G5".

**Studies:**
- [28B](../28b-expressive-morphology.md): the sheet solver and surface nets introduced
- [28G](../28g-porous-accretive-membrane.md), [28H](../28h-membrane-hierarchy.md), [28J](../28j-tissue-transmission.md): the porous membrane, 04C′
- [28K](../28k-grown-membrane.md): grown membranes, genomes B and G5
- [102](../102-spatial-foraging-anatomy.md), [105](../105-living-gathering-tissue.md): the gathering tissue's body
- [Study archive](../studies.md)
