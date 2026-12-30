[Русская версия](README.ru.md)

# X8 Lab

Dijkstra's THE multiprogramming system (1968) on the Electrologica X8, in a
browser page. You change the system in its assembly language, ELAN, the assembler
of `impl/x8-the` makes a paper tape, and the X8 reads the tape and runs. Six labs
with 14 tasks check the result on the teleprinter and the line printer.

The assembler is the project's Python program, unchanged. It runs on Python built
for WebAssembly, which the image carries, so nothing is loaded from outside the
cluster.

| parameter | default | what it does |
|---|---|---|
| `start` | `labs` | `labs` opens the exercises, `machine` the running machine at its real speed |
| `host` | `""` | external host name; empty means no ingress is created |
| `ingressClassName` | `""` | ingress class; empty means the cluster default |
| `clusterIssuer` | `""` | cert-manager issuer for the certificate of the host |
| `replicas` | `1` | number of replicas |
| `image` | — | image `labs-web` of the same release |

For the same machine as a virtual machine of the cluster, use `x8-vm`.
