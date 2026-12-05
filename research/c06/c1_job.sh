#!/bin/zsh
# Study 95: one C1 run (c1_job.sh MINUTES variant:seed), bounded by an alarm; its PID (the run's own, after exec) in
# runs/c1/pids.txt.
cd "$(dirname "$0")"
MIN=$1; spec=$2; v=${spec%%:*}; s=${spec##*:}
cfg=$(python3 -c "import json; print(json.dumps(json.load(open('c1_variants.json'))['$v']))")
echo "$$ $v $s $(date +%H:%M:%S)" >> runs/c1/pids.txt
OUT=runs/c1 SEED=$s MIN=$MIN FLUSH=240 C1="$cfg" exec perl -e 'alarm shift; exec @ARGV' $(( MIN * 2 + 600 )) node --import ./register.mjs collective.mjs > runs/c1/log_${v}_s${s}.txt 2>&1
