#!/bin/bash
# Background render queue.  queue.sh draft full   -> a rough cut of every shot first, then every shot at full quality.
# For each shot in $W/queue.txt: render its plates (resuming where it stopped), then conform the clip into $W/<pass>/clips.
# One job at a time on purpose: every step already uses all cores, and two at once measured about 1.6x slower overall.
W=${SPOLIA_WORK:-/tmp/claude-0/s/085673141659/scratchpad}; cd "$(dirname "$0")"; touch $W/queue.txt
echo -400 > /proc/$$/oom_score_adj 2>/dev/null      # if memory runs out, something else goes, not a render that has been running for hours
exec 9> $W/queue.lock; flock -n 9 || { echo "a queue is already running"; exit 1; }
for pass in "$@"; do
  case $pass in
    draft) args="--pct 50 --quality .5 --step 4";;
    full)  args="--pct 120 --quality 2 --step -1";;         # native 1920x804, twice the samples, real frames (see FULL2)
    *) echo "unknown pass $pass"; exit 1;;
  esac
  export SPOLIA_FRAMES=$W/$pass/frames SPOLIA_CLIPS=$W/$pass/clips; mkdir -p $SPOLIA_FRAMES $SPOLIA_CLIPS; touch $W/$pass/done.txt
  while true; do
    s=""
    while read -r q; do [ -z "$q" ] || [ -f $SPOLIA_CLIPS/$q.mkv ] || grep -qxF "FAIL $pass $q" $W/queue.log 2>/dev/null || { s=$q; break; }; done < $W/queue.txt
    [ -z "$s" ] && break
    # low on disk: drop the plates of shots whose clip is already finished, oldest first
    for d in $(ls -trd $W/*/frames/*/ 2>/dev/null); do
      [ $(df --output=avail -BG $W | tail -1 | tr -dc 0-9) -ge 12 ] && break
      p=$(dirname $(dirname $d)); [ -f $p/clips/$(basename $d).mkv ] && { echo "low disk: removing plates $d"; rm -rf "$d"; }
    done
    if ! grep -qxF $s $W/$pass/done.txt; then
      for try in 1 2 3 4; do nice -n 12 python3 render.py $s --threads 4 $args >> $SPOLIA_FRAMES/$s.log 2>&1; r=$?; [ $r -eq 137 ] || break; echo "$s killed, taken up again $(date)"; rm -f $SPOLIA_FRAMES/$s/*.tmp.exr; sleep 30; done
      [ $r -eq 0 ] && echo $s >> $W/$pass/done.txt || { echo "FAIL $pass $s" >> $W/queue.log; continue; }
    fi
    nice -n 12 python3 conform.py $s --threads 4 > $SPOLIA_CLIPS/$s.log 2>&1 && [ -f $SPOLIA_CLIPS/$s.mkv ] || echo "FAIL $pass $s" >> $W/queue.log
  done
  echo "PASS $pass finished $(date)"
done
