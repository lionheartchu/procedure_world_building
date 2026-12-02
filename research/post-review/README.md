# Post-review research (not part of the Final Review release)

Headless scripts behind docs 75 (C02, long-term spatial evolution, `/habitat/ahab10`) and 76 (C03, resident renewal).
They import the app's own modules unchanged. Each sets `SRC` to an absolute path of `react-app/src`: change it to
your checkout.

```
node --import ./register.mjs longrun.mjs     # C02: 8 h of the unchanged ahab9 ecology; OUT=<dir> MIN=480
node --import ./register.mjs grow.mjs        # C02: growth plans, KEY=ahab9|ahab10 MODE=arrive CP=240
node --import ./register.mjs renew.mjs       # C03: MODE=base|renew|renewW|seed|seedW SEED=0..2 MIN=480
python3 c02_analyse.py / plan.py / c03_analyse.py
```

`register.mjs` and `hooks.mjs` let Node resolve the app's extensionless imports.
