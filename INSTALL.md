# Installing Paleocomputing

*Русская версия: [INSTALL.ru.md](INSTALL.ru.md)*

[What Paleocomputing is](README.md) · [Handbook](https://tym83.github.io/paleocomputing/manual/)

## What you will get

| Application | What it gives you | Cozystack | Any Kubernetes | Your own computer |
|---|---|---|---|---|
| Ada Colors | RED, GREEN, BLUE and YELLOW, the four designs from which Ada was chosen, with compilers and 31 labs in the browser | yes | yes | [online](https://tym83.github.io/paleocomputing/red/labs.html) or Docker |
| Oberon Studio | Wirth's Oberon compiler and a RISC5 processor in the browser, with seven labs | yes | yes | [online](https://tym83.github.io/paleocomputing/studio/) or Docker |
| X8 Lab | Dijkstra's THE system on the Electrologica X8 in the browser, with six labs | yes | yes | [online](https://tym83.github.io/paleocomputing/x8/lab.html) or Docker |
| Oberon Lab | The whole Oberon system in the browser, on Wirth's processor description, with exercises and a book | yes | yes | [online](https://tym83.github.io/paleocomputing/oberon/lab.html) or Docker |
| Language Pack | One run of an Oberon, RED, GREEN, BLUE or YELLOW program as a job | yes | yes | Docker |
| Handbook | A chapter for every application, or your own pages | yes | yes | [online](https://tym83.github.io/paleocomputing/manual/) |
| Oberon VM, Oberon Air | An Oberon workstation as a virtual machine, and the radio that connects several | yes | yes, with KubeVirt | [plain QEMU](qemu/GUIDE.md) |
| X8 VM | The X8 with THE as a virtual machine | yes | yes, with KubeVirt | no: the X8 Lab has the same machine |
| Oberon Kube | A small Kubernetes made of Oberon machines | yes | no: it orders its parts from the connected catalog; lab O7 of Oberon Studio runs the same control plane | [online](https://tym83.github.io/paleocomputing/oberon/kube.html) |
| Workbench | Oberon Lab, the Handbook and, if you want, X8 Lab, ordered as one | yes | no, for the same reason: install the three | no |

## In Cozystack

### What you need

- Cozystack 1.7.1 or later. It is the first release whose `cozypkg` checks the signature of a repository.
- To connect the catalog, administrator access to the Cozystack cluster. For ordering, the kubeconfig of a tenant or the role `super-admin` in it. The role `admin` covers only the applications that come with Cozystack.
- `cozypkg`, `kubectl` and the [Flux command line](https://fluxcd.io/flux/installation/#install-the-flux-cli). `cozypkg` calls `flux` to download the catalog.
- In the quota of the tenant, for each application with a web page, a limit of 0.5 CPU and 128 MiB of memory. A Handbook takes 0.2 CPU and 64 MiB, and a Language Pack 0.5 CPU and 512 MiB while its program runs. These applications need no disk.
- For Oberon VM, X8 VM and Oberon Kube, the KubeVirt that Cozystack installs, and a volume of 1 GiB for every machine. An Oberon machine keeps one processor core of its host busy all the time.

### Get cozypkg

Linux, amd64. For arm64, replace `amd64` in all names:

```sh
curl -fsSLO https://github.com/cozystack/cozystack/releases/download/v1.8.1/cozypkg-linux-amd64.tar.gz
curl -fsSLO https://github.com/cozystack/cozystack/releases/download/v1.8.1/cozypkg-checksums.txt
sha256sum --check --ignore-missing cozypkg-checksums.txt
tar -xzf cozypkg-linux-amd64.tar.gz cozypkg
sudo install cozypkg /usr/local/bin/
```

macOS, Apple silicon. For Intel, replace `arm64` with `amd64`:

```sh
curl -fsSLO https://github.com/cozystack/cozystack/releases/download/v1.8.1/cozypkg-darwin-arm64.tar.gz
curl -fsSLO https://github.com/cozystack/cozystack/releases/download/v1.8.1/cozypkg-checksums.txt
shasum -a 256 --check --ignore-missing cozypkg-checksums.txt
tar -xzf cozypkg-darwin-arm64.tar.gz cozypkg
sudo install cozypkg /usr/local/bin/
```

### Administrator: connect the catalog

The catalog is two repositories, languages and machines. `tap` registers a repository and installs nothing:

```sh
cozypkg tap oci://ghcr.io/tym83/paleocomputing/languages:v0.1.25
cozypkg tap oci://ghcr.io/tym83/paleocomputing/machines:v0.1.25
```

To put their applications into the catalog of every tenant, create a `Package` for each:

```bash
kubectl apply -f - <<EOF
apiVersion: cozystack.io/v1alpha1
kind: Package
metadata:
  name: paleocomputing.languages
spec:
  variant: default
---
apiVersion: cozystack.io/v1alpha1
kind: Package
metadata:
  name: paleocomputing.machines
spec:
  variant: default
EOF
```

`cozypkg add paleocomputing.languages paleocomputing.machines` creates the same packages and asks for the variant of each in the terminal. There is only one, so press Enter:

```
PackageSource: paleocomputing.languages
Available variants:
  1. default
Select variant [1]:
```

`cozypkg` 1.8.1 can also ask about packages of the platform itself that this catalog does not need, such as `cozystack.keycloak`, and Enter installs them. If you see such a question, press Ctrl-C: nothing is created before the last answer. The manifest of the `Package` asks nothing.

The catalog is ready when both packages are, and this command lists eleven applications:

```sh
kubectl get package paleocomputing.languages paleocomputing.machines
kubectl get applicationdefinitions | grep -E 'ada-colors|oberon|x8|langpack|handbook|workbench'
```

The API server of Cozystack then restarts to learn the new kinds, which takes up to three minutes. Until it is done, an order can fail with `no matches for kind`. Wait for it:

```bash
until kubectl api-resources --api-group=apps.cozystack.io 2>/dev/null | grep oberon; do sleep 5; done
kubectl -n cozy-system rollout status deployment/cozystack-api
```

### Administrator: virtual machines with foreign processors

Skip this part if you do not need Oberon VM, X8 VM and Oberon Kube.

These machines need two changes to KubeVirt. The first is the feature gate `Sidecar`. Look at the gates that are already set, and keep them in the list when you add this one:

```sh
kubectl get package cozystack.kubevirt -o jsonpath='{.spec.components.kubevirt.values.extraFeatureGates}'
kubectl patch package cozystack.kubevirt --type merge \
  -p '{"spec":{"components":{"kubevirt":{"values":{"extraFeatureGates":["Sidecar"]}}}}}'
kubectl -n cozy-kubevirt get kubevirt kubevirt -o jsonpath='{.spec.configuration.developerConfiguration.featureGates}'
```

Cozystack writes this package itself, so look at the last command again after an update of the platform.

The second change is a `virt-launcher` image that has the emulators. **It affects every virtual machine of the cluster.** KubeVirt moves all of them to the new image: it migrates those that can migrate and restarts the others. Choose the time for it, and then give your consent with the annotation:

```sh
cozypkg tap oci://ghcr.io/tym83/paleocomputing/platform:v0.1.25
cozypkg add paleocomputing.platform --allow-privileged
kubectl -n cozy-kubevirt annotate kubevirt kubevirt paleocomputing.io/allow-workload-update=true
kubectl -n cozy-kubevirt get configmap kubevirt-paleo-launcher-status -o jsonpath='{.data.state}'
```

The last command prints `Applied` when the machines can be ordered.

### Tenant: order

In the dashboard, open the category **Paleocomputing**, choose an application, give it a name and create it. Every setting has a default.

The same as a manifest, for a tenant called `example`:

```yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: AdaColors
metadata:
  name: demo
  namespace: tenant-example
spec:
  language: green
```

The names of the resources are the name of the application and the name of the order:

```sh
kubectl -n tenant-example wait deployment/ada-colors-demo --for=condition=Available --timeout=5m
kubectl -n tenant-example port-forward service/ada-colors-demo 8080:80
```

Forwarding a port, here and below, takes the rights of a platform administrator: the roles of a tenant do not include it.

Open <http://localhost:8080/>. A browser gives Ada Colors the shared memory that it needs only on localhost or over https, so an address like `http://10.0.0.5:8080/` does not work for it.

For an address of its own, set `host` to a name that leads to the ingress of the cluster. Add `clusterIssuer`, for example `letsencrypt-prod`, for a certificate.

What to order next, with a manifest for every application, is in the [handbook](https://tym83.github.io/paleocomputing/manual/).

### Update and remove

To update, the administrator runs `cozypkg tap` with the new version for each repository. The applications that run are updated too. A virtual machine keeps its disk.

A tenant deletes an order in the dashboard, or with

```sh
kubectl -n tenant-example delete adacolors.apps.cozystack.io demo
```

Nothing stays behind. The disk of a virtual machine is deleted with it.

The administrator removes the catalog when all orders are gone:

```sh
cozypkg del paleocomputing.languages paleocomputing.machines paleocomputing.platform
cozypkg untap paleocomputing.languages
cozypkg untap paleocomputing.machines
cozypkg untap paleocomputing.platform
```

## On any Kubernetes

### Applications in the browser

They need Helm 3.8 or later and one namespace, and no other rights:

```sh
helm install ada-colors oci://ghcr.io/tym83/paleocomputing/charts/ada-colors --version 0.1.25 \
  --namespace paleocomputing --create-namespace --wait
kubectl -n paleocomputing port-forward service/ada-colors 8080:80
```

Open <http://localhost:8080/>. The others install in the same way, and their services have the names of the releases:

```sh
helm install oberon-studio oci://ghcr.io/tym83/paleocomputing/charts/oberon-studio --version 0.1.25 --namespace paleocomputing --create-namespace --wait
helm install x8-lab oci://ghcr.io/tym83/paleocomputing/charts/x8-lab --version 0.1.25 --namespace paleocomputing --create-namespace --wait
helm install oberon-lab oci://ghcr.io/tym83/paleocomputing/charts/oberon-lab --version 0.1.25 --namespace paleocomputing --create-namespace --wait
helm install handbook oci://ghcr.io/tym83/paleocomputing/charts/handbook --version 0.1.25 --namespace paleocomputing --create-namespace --wait
```

The settings in the handbook are the values of the charts. `helm show values oci://ghcr.io/tym83/paleocomputing/charts/ada-colors --version 0.1.25` lists them.

### One run of a program

Save this as `hello.yaml`:

```yaml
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

```sh
helm install hello oci://ghcr.io/tym83/paleocomputing/charts/langpack --version 0.1.25 \
  --namespace paleocomputing --create-namespace --values hello.yaml --wait --wait-for-jobs
kubectl -n paleocomputing logs job/hello
```

The log ends with `hello, RISC5`.

### Virtual machines

Oberon VM and X8 VM need [KubeVirt](https://kubevirt.io/user-guide/cluster_admin/installation/) v1.8.4 or v1.9.0. The guide [Oberon in your own KubeVirt](kubevirt/GUIDE.md) prepares it in steps 1 and 2: the feature gate `Sidecar` and the `virt-launcher` image. It also shows how to go back. After these steps, with the name of a storage class of your cluster in place of `standard`:

```sh
helm install wirth oci://ghcr.io/tym83/paleocomputing/charts/oberon-vm --version 0.1.25 \
  --namespace paleocomputing --create-namespace --set storageClass=standard
kubectl -n paleocomputing wait vm/oberon-vm-wirth --for=condition=Ready --timeout=20m
virtctl -n paleocomputing vnc oberon-vm-wirth
```

### Update and remove

`helm upgrade` with a new `--version` updates an application, and `helm uninstall ada-colors --namespace paleocomputing` removes it with everything it made.

## On your own computer

The labs are [on the web](https://tym83.github.io/paleocomputing/), with nothing to install. The same pages from Docker work without a network:

```sh
docker run --rm -p 8080:8080 ghcr.io/tym83/paleocomputing/labs-web:v0.1.25
```

Open <http://localhost:8080/>. It is the handbook, with links to all the labs. The Oberon system is in another image:

```sh
docker run --rm -p 8081:8080 ghcr.io/tym83/paleocomputing/oberon-web:v0.1.25
```

Open <http://localhost:8081/>.

To compile and run a file from the current directory, `Hello.Mod` from above or a program in RED (`.red`), GREEN (`.grn`), BLUE (`.blu`) or YELLOW (`.yel`):

```sh
docker run --rm --volume "$PWD:/src:ro" ghcr.io/tym83/paleocomputing/oberon-run:v0.1.25 Hello.Mod -- Hello.World
docker run --rm --volume "$PWD:/src:ro" ghcr.io/tym83/paleocomputing/ada-colors-run:v0.1.25 hello.grn
```

The Oberon machine in QEMU, with a window over VNC, is in the [guide for plain QEMU](qemu/GUIDE.md).

## When it does not work

**`cozypkg tap` ends with `exec: "flux": executable file not found in $PATH`.** It downloads the catalog with the Flux command line. Install it and run `tap` again.

**An application has no pod.** The quota of the namespace is too small. The reason is in the events:

```console
$ kubectl -n tenant-example get events --field-selector reason=FailedCreate
... is forbidden: exceeded quota: q, requested: limits.cpu=500m, used: limits.cpu=0, limited: limits.cpu=300m
```

Free a part of the quota, or ask the administrator for more.

**Ada Colors says "The browser gave no shared memory".** The page was opened over plain http by an address other than localhost. Set `clusterIssuer` together with `host`, or use `kubectl port-forward`.

**A Language Pack does not finish.** The program has an error, and the job tries it a second time. The log has the message of the compiler, with the position:

```console
$ kubectl -n tenant-example logs job/langpack-hello
OR Compiler  18.4.2016
  compiling Hello
  pos 198 no END
  pos 204 period missing
compilation FAILED
```

**A virtual machine is not ready, and the state of the launcher is `NeedsConsent`.** The administrator has not allowed the change of the `virt-launcher` image. This command shows the state:

```sh
kubectl -n cozy-kubevirt get configmap kubevirt-paleo-launcher-status -o jsonpath='{.data.state}'
```

Set the annotation from [the part about virtual machines](#administrator-virtual-machines-with-foreign-processors).

**The state of the launcher stays `Rolling`.** The new `virt-controller` pod waits for room on a node. It runs next to the old one until the change is done.

**`no matches for kind "VirtualMachine"`.** The cluster has no KubeVirt. Install it, or take Oberon Lab, Oberon Studio or X8 Lab, which do not need it.

**Oberon does nothing when you click a command.** Commands run with the middle button of the mouse. Without one, hold Alt and click the left button.
