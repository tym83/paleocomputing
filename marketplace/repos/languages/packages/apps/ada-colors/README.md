[Русская версия](README.ru.md)

# Ada Colors

RED, GREEN, BLUE and YELLOW are the four languages designed in 1977–79 for the US
Department of Defense. GREEN won and became Ada. This application is a browser
page with a compiler for each of them, 31 labs with checks, and the examples: the
ten contract problems of 1979, Dijkstra's THE and a small Kubernetes in every one
of the four languages.

The compilers are the ones of `impl/ada-colors`, each written in its own language
and built for WebAssembly. The page also carries clang, so nothing is loaded from
outside the cluster, and the cluster only serves files.

| parameter | default | what it does |
|---|---|---|
| `start` | `labs` | `labs` opens the exercises, `editor` a program of your own |
| `language` | `red` | the language of the first exercise or example |
| `host` | `""` | external host name; empty means no ingress is created |
| `ingressClassName` | `""` | ingress class; empty means the cluster default |
| `clusterIssuer` | `""` | cert-manager issuer for the certificate of the host |
| `replicas` | `1` | number of replicas |
| `image` | — | image `labs-web` of the same release |

Tasks of these languages are threads, and a browser gives a page shared memory
only over https or on localhost. Set `clusterIssuer` together with `host`, or use
`kubectl port-forward`.

For programs without a browser use `langpack` with the image `ada-colors-run`.
