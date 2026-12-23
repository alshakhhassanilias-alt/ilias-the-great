#!/bin/bash
# Conforms every shot whose plates are complete (listed in done.txt) into clips/, one at a time.
W=${SPOLIA_WORK:-/tmp/claude-0/s/085673141659/scratchpad}; cd "$(dirname "$0")"; mkdir -p $W/clips
while true; do
  for s in $(cat $W/done.txt 2>/dev/null); do
    [ -e $W/clips/$s.mkv ] && continue
    nice -n 8 python3 conform.py $s > $W/clips/$s.log 2>&1 || { echo "CONFFAIL $s" >> $W/queue.log; sleep 60; }
  done; sleep 10
done
