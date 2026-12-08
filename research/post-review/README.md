# Post-review research (not part of the Final Review release)

Headless scripts behind docs 75 (C02, long-term spatial evolution, `/habitat/ahab10`), 76 (C03, resident renewal, the
experiment) and 77 (C03 implemented, `/habitat/ahab11`). They import the app's own modules. Run them from this folder.

```
node --import ./register.mjs longrun.mjs     # C02: 8 h of the unchanged ahab9 ecology; OUT=<dir> MIN=480
node --import ./register.mjs grow.mjs        # C02: growth plans, KEY=ahab9|ahab10 MODE=arrive CP=240
node --import ./register.mjs renew.mjs       # C03, doc 76: the rules patched in, MODE=base|renew|renewW|seed|seedW SEED=0..2 MIN=480
python3 c03_analyse.py                       # doc 76's tables and figures, from renew.mjs's rn_*.json
node --import ./register.mjs renewal.mjs     # C03, doc 77: the app's own renewal, as /habitat/ahab11 runs it
                                             #   MODE=base|v2|v2w|v2wf SEED=0.. MIN=960 [STAND=…] [GROW=0] OUT=<dir>
DIR=<dir> FIG=<dir> python3 c03_renewal_analyse.py   # doc 77's tables and figures; checks doc 76 is reproduced
python3 c02_analyse.py / plan.py
```

- `renew.mjs` keeps doc 76's experiment as it was run: the birth rule replaced by patching `Lifecycle` in the script.
  `renewal.mjs` runs the same rules from the app (`lib/lifecycle.js` `RENEW`, `Lifecycle.renewFrom`), turned on at
  arrival as the Habitat does. Its `v2` and `v2w` reproduce doc 76's `seed` and `seedW` exactly, minute by minute;
  `doc76_reference.json` holds doc 76's runs, digested, for that check (`c03_renewal_analyse.py` reads it).
- `longrun.mjs`, `grow.mjs` and `renew.mjs` set `SRC` to an absolute path of `react-app/src`: change it to your
  checkout. `renewal.mjs` finds it relative to this folder (`SRC=` overrides).
- `register.mjs` and `hooks.mjs` let Node resolve the app's extensionless imports and JSX (with the app's own rolldown).
