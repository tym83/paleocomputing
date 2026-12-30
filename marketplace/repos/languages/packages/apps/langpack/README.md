[Русская версия](README.ru.md)

# langpack

An environment for a programming language: what you can work with it in.

## About "serverless"

Cozystack has no FaaS substrate: neither Knative nor an equivalent is installed
in the tree. So there is nothing to provide scale-to-zero on an incoming
request, and promising it would be dishonest.

The practical property that serverless is usually chosen for, "nothing spins
idle", is provided here by the `job` mode: the environment comes up for the
duration of a run and disappears. The `service` mode is an ordinary
permanently running environment: a REPL, a notebook, an IDE.

## Sources

The program is placed into `srcdir` (`/src` by default) read-only: it is a
`ConfigMap`. The working directory `workdir` (`/work`) is an empty writable
volume where the language puts whatever it produces. Copying the sources
elsewhere is the image's own business; the chart imposes neither a shell nor an
extra container for that.

`srcdir` equal to `workdir` is rejected: the read-only volume would cover the
working directory.

| parameter | default | what it does |
|---|---|---|
| `language` | — | language name, required |
| `image` | — | image with the implementation, required |
| `mode` | `job` | `job` is a one-off run, `service` a persistent environment |
| `program` | `[]` | sources: `path`, `content`; without them the Oberon image compiles and runs a short greeting |
| `command` / `args` | `[]` | what to run |
| `host` | `""` | external host name; cannot be set in `job` mode |

## RED, GREEN, BLUE and YELLOW

The `ada-colors-run` image carries all four languages of the DoD-1 competition:
RED and GREEN, the finalists of 1979, and BLUE and YELLOW, the 1978 designs
that lost first. Each has a compiler written in the language itself, covering
the whole language. The extension picks the language: `.red` for RED, `.grn`
for GREEN, `.blu` for BLUE, `.yel` for YELLOW (YELLOW programs get the standard
prelude in front). Several files of one language are joined in the order given
in `args`.

```yaml
language: RED
image: ghcr.io/tym83/paleocomputing/ada-colors-run:dev
mode: job
program:
  - path: hello.red
    content: |
      CAPSULE main EXPORTS NONE;
         WRITELN("hello from 1979");
      END CAPSULE main;
```

The output is the job's log. A translation error is printed as the
translator's message with its line number, and the job fails.
