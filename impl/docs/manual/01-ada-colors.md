# Ada Colors

In 1977 the US Department of Defense asked four companies to design the same language. The drafts had colours instead of names, so that nobody could tell who had written them. RED was Intermetrics, GREEN Cii Honeywell Bull, BLUE SofTech and YELLOW SRI International. GREEN won in 1979 and became Ada. None of the other three ever had a compiler in general use.

Here all four have one, and each compiler is written in its own language. Ada Colors puts them into a browser page. You write a program, the compiler translates it to C, clang turns the C into WebAssembly, and the result runs in the same page.

## Order it

```yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: AdaColors
metadata:
  name: demo
spec:
  start: labs
  language: green
  host: ada.example.org
  clusterIssuer: letsencrypt-prod
```

Every task of these languages is a thread, and threads need shared memory. A browser gives shared memory only to a page that came over https or from localhost. So set `clusterIssuer` together with `host`, or use a port-forward:

```sh
kubectl -n tenant-example port-forward svc/ada-colors-demo 8080:80
```

Then open <http://localhost:8080/>. The first run loads clang, about 20 MB compressed. The browser keeps it for the next runs.

## The labs

There are 31 labs with 80 tasks: ten for RED, six for GREEN, seven for BLUE and eight for YELLOW. A task asks you to look at a program, to change it or to break it. After the run the page checks the output and says what the result means.

If you have an hour, take the same question in all four languages: what happens to a lock when its owner fails? RED (05) and BLUE (b5) give the lock back by themselves. In GREEN (g5) nobody does, and the second worker waits for ever.

## Your own program

`start: editor` opens a page with the same compilers and the example programs. Among them are the ten test problems that the Department of Defense gave to the finalists, with the 1979 solutions in RED and GREEN, Dijkstra's THE system and a small Kubernetes in all four languages.

For a run without a browser, for example in a pipeline, order a [Language Pack](08-langpack.md) with the image `ada-colors-run`.
