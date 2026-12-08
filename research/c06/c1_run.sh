#!/bin/zsh
# Study 95 (docs/95): C1 runs, a bounded queue (xargs -P: at most CONCURRENCY at once).
# Usage: c1_run.sh MINUTES CONCURRENCY "variant:seed" ...
cd "$(dirname "$0")"
MIN=$1; P=$2; shift 2
mkdir -p runs/c1
printf '%s\n' "$@" | xargs -P $P -n 1 ./c1_job.sh $MIN
echo "queue done $(date +%H:%M:%S)" >> runs/c1/done.txt
