/* Emscripten's file system finds an open file by its name, so fstat() on the
   unlinked file of tmpfile() fails, and Norebo asks for the length of every new
   file. In the browser a temporary file therefore keeps its name (build.sh
   compiles norebo.c with -Dtmpfile=named_tmpfile). */
#include <stdio.h>

FILE *named_tmpfile(void) {
  static int n;
  char name[32];
  snprintf(name, sizeof name, "/tmp/norebo%d", n++);
  return fopen(name, "w+b");
}
