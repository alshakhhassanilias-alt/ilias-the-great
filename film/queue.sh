#!/bin/bash
# Background render farm of two: each worker takes the next free shot from $W/queue.txt and resumes where it stopped.
W=${SPOLIA_WORK:-/tmp/claude-0/s/085673141659/scratchpad}; cd "$(dirname "$0")"; touch $W/queue.txt $W/done.txt; mkdir -p $W/claims
while true; do
  s=""
  while read -r q; do [ -z "$q" ] && continue; grep -qxF "$q" $W/done.txt && continue; mkdir $W/claims/$q 2>/dev/null && { s=$q; break; }; done < $W/queue.txt
  if [ -z "$s" ]; then sleep 5; continue; fi
  nice -n 12 python3 render.py $s --threads 4 >> $W/frames/$s.log 2>&1 && echo $s >> $W/done.txt || echo "FAIL $s" >> $W/queue.log
done
