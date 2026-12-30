#!/usr/bin/env bash
# Build what site/studio/ serves: Norebo as WebAssembly, the four compilers and
# the programs. The results are committed, because Pages serves static files.
#
#   impl/studio/build.sh           build and write into site/studio/
#   impl/studio/build.sh --check   build and compare with what is committed
#   impl/studio/build.sh --texts   only programs.js: nothing is compiled
#
# Needs docker for emscripten (the same image as impl/x8-the), a C compiler,
# perl and python3 for the toolchains, node.
set -euo pipefail
cd "$(dirname "$0")/.."
mode=${1:-}
out=build/studio
mkdir -p "$out"
if [ "$mode" != --texts ]; then
  make -s ext/norebo/norebo.bin
  for c in A B E F; do bash tools/build_cfg_toolchain.sh $c; done
  emcc=(emcc)
  command -v emcc > /dev/null || emcc=(docker run --rm -u "$(id -u):$(id -g)" -v "$PWD:/src" -w /src docker.io/emscripten/emsdk:3.1.74 emcc)
  "${emcc[@]}" -O2 -std=gnu99 -w -Dtmpfile=named_tmpfile \
    ext/norebo/Runtime/norebo.c ext/norebo/Runtime/risc-cpu.c studio/tmpfile.c -o "$out/norebo.js" \
    -sMODULARIZE -sEXPORT_ES6 -sEXPORT_NAME=Norebo -sENVIRONMENT=web,worker,node -sEXIT_RUNTIME=1 \
    -sEXPORTED_RUNTIME_METHODS=FS,ENV,callMain -sINVOKE_RUN=0 -sFORCE_FILESYSTEM -sINITIAL_MEMORY=32MB
fi
node studio/pack.mjs "$out" $mode
