Compiles every shader the way Chrome on Windows does (ANGLE, Direct3D 11, Microsoft's compiler), which has
stricter limits than software drawing: 16 textures per shader, for one.

1. `run/` needs `av_libglesv2.dll` (NuGet Avalonia.Angle.Windows.Natives, win-x64), `d3dcompiler_47.dll`
   (inside the PyQt5-Qt5 win_amd64 wheel) and `t.exe` (`x86_64-w64-mingw32-gcc -O1 -w -o run/t.exe t.c -static`).
2. With the game served on port 8123: `node dump.cjs medium run/medium`, for each graphics level.
3. `./win.sh low medium high ultra` (Wine and Xvfb).
