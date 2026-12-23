#!/bin/bash
# Background render queue: takes the next unfinished shot from $W/queue.txt, renders its plates (resuming where it stopped), then conforms the clip.
# One job at a time on purpose: every step already uses all cores, and two at once measured about 1.6x slower overall.
W=${SPOLIA_WORK:-/tmp/claude-0/s/085673141659/scratchpad}; cd "$(dirname "$0")"; touch $W/queue.txt $W/done.txt; mkdir -p $W/claims $W/clips
exec 9> $W/queue.lock; flock -n 9 || { echo "a queue is already running"; exit 1; }
while true; do
  s=""
  while read -r q; do [ -z "$q" ] || [ -f $W/clips/$q.mkv ] || grep -qxF "FAIL $q" $W/queue.log 2>/dev/null || { s=$q; break; }; done < $W/queue.txt
  if [ -z "$s" ]; then sleep 5; continue; fi
  if ! grep -qxF $s $W/done.txt; then
    nice -n 12 python3 render.py $s --threads 4 >> $W/frames/$s.log 2>&1 && echo $s >> $W/done.txt || { echo "FAIL $s" >> $W/queue.log; continue; }
  fi
  nice -n 12 python3 conform.py $s --threads 4 > $W/clips/$s.log 2>&1 && [ -f $W/clips/$s.mkv ] || echo "FAIL $s" >> $W/queue.log
done
