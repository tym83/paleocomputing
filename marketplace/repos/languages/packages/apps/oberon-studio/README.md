[Русская версия](README.ru.md)

# Oberon Studio

Write a module in Oberon-07, compile it with Niklaus Wirth's compiler and run it
on an emulator of his RISC5 processor, all in a browser page. Seven labs with 22
tasks cover commands, type extension, array bounds, a language model and the
control loop of a small Kubernetes.

Four builds of the compiler show what an array bounds check costs: without a
check, with Wirth's two instructions, with the instruction `CHK`, and with
descriptors and the instruction `IDX` (episodes 9 and 14 of the series). The page
counts the cycles of the processor.

The pages are `site/studio`, built by `impl/studio/build.sh`. The cluster only
serves files, and plain http is enough.

| parameter | default | what it does |
|---|---|---|
| `start` | `labs` | `labs` opens the exercises, `editor` a module of your own |
| `host` | `""` | external host name; empty means no ingress is created |
| `ingressClassName` | `""` | ingress class; empty means the cluster default |
| `clusterIssuer` | `""` | cert-manager issuer for the certificate of the host |
| `replicas` | `1` | number of replicas |
| `image` | — | image `labs-web` of the same release |
