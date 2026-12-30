[English version](08-langpack.md)

# Language Pack

Language Pack один раз запускает программу в виде задания (Job) и оставляет её вывод в журнале. До запуска и после него ничего не работает. Язык определяется образом.

## Оберон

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

Результат выводит команда `kubectl -n tenant-example logs job/langpack-hello`.

## RED, GREEN, BLUE и YELLOW

Укажите в параметре `image` образ `ada-colors-run` из того же релиза, `ghcr.io/tym83/paleocomputing/ada-colors-run`. Компилятор выбирается по расширению файла: `.red`, `.grn`, `.blu` или `.yel`.

Если в программе ошибка, задание завершается неудачей, а в журнале остаётся сообщение компилятора с номером строки. Чтобы попробовать эти языки без заданий, возьмите [Ada Colors](01-ada-colors.ru.md) или [Oberon Studio](02-oberon-studio.ru.md).
