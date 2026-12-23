#!/bin/bash
# Background render farm of one: takes shots from $W/queue.txt in order, resumes where it stopped.
W=${SPOLIA_WORK:-/tmp/claude-0/s/085673141659/scratchpad}; cd "$(dirname "$0")"; touch $W/queue.txt $W/done.txt
while true; do
  s=$(grep -vxFf $W/done.txt $W/queue.txt | head -1)
  if [ -z "$s" ]; then sleep 5; continue; fi
  nice -n 12 python3 render.py $s --threads 4 >> $W/frames/$s.log 2>&1 && echo $s >> $W/done.txt || { echo "FAIL $s" >> $W/queue.log; echo $s >> $W/done.txt; }
done
