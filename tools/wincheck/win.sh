#!/bin/bash
# win.sh dir... : compile every drawing step the way Chrome on Windows does
cd "$(dirname "$0")/run"; pgrep -x Xvfb >/dev/null || { Xvfb :77 -screen 0 640x480x24 >/dev/null 2>&1 & sleep 1; }
for d in "$@"; do env -i PATH=/usr/bin:/bin HOME=/root WINEPREFIX=$PWD/../wp3 WINEDLLOVERRIDES="d3dcompiler_47=n;mscoree=;mshtml=" DISPLAY=:77 LIBGL_ALWAYS_SOFTWARE=1 timeout 55 wine t.exe $d 60 2>&1 | grep "GPU\|FAIL\|lit\|penv\|cmix\|done" | cut -c1-600; done
