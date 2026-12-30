# Language Pack

A Language Pack runs a program once, as a job, and leaves the output in the log. Nothing runs before or after. The image decides the language.

## Oberon

```yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: LangPack
metadata:
  name: hello
spec:
  language: Oberon
  program:
    - path: Hello.Mod
      content: |
        MODULE Hello;
          IMPORT Texts, Oberon;
          VAR W: Texts.Writer;
          PROCEDURE World*;
          BEGIN Texts.WriteString(W, "hello, RISC5"); Texts.WriteLn(W);
            Texts.Append(Oberon.Log, W.buf)
          END World;
        BEGIN Texts.OpenWriter(W)
        END Hello.
  args: ["Hello.Mod", "--", "Hello.World"]
```

Read the result with `kubectl -n tenant-example logs job/langpack-hello`.

## RED, GREEN, BLUE and YELLOW

Set `image` to the image `ada-colors-run` of the same release, `ghcr.io/tym83/paleocomputing/ada-colors-run`. The extension of the file chooses the compiler: `.red`, `.grn`, `.blu` or `.yel`.

A program with an error makes the job fail, and the log has the message of the compiler with the number of the line. To try the languages without a job, take [Ada Colors](01-ada-colors.md) or [Oberon Studio](02-oberon-studio.md).
