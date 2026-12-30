# Oberon Kube

Oberon Kube is a small Kubernetes in which everything is Oberon. The control plane is one module of less than a thousand lines. The nodes are Oberon machines, and they talk to the control plane over the radio of Project Oberon.

## Order it

```yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: OberonKube
metadata:
  name: farm
spec:
  nodes: 2
  key: 00c0ffee00c0ffee
  deployments: web 4 Ticker
```

One order makes an air, a control plane and a machine for each node. They need the same things from the administrator as an [Oberon VM](05-oberon-vm.md). Every machine keeps one processor core of its host busy, because the main loop of Oberon never sleeps.

Change the key before you use it. Every message on the air is signed with it, and the nodes obey only messages with the right signature.

## Try it

Open the VNC console of the control plane and run `Kube.Get`. It lists the nodes, the deployment and the pods. `Kube.Apply web 6 Ticker2` scales the deployment and rolls it over to another module, one pod at a time. Then stop the machine of a node in the dashboard and watch its pods move.

A pod is an Oberon module that the node loads. `Ticker` and `Ticker2` are on the disk of every node, and `Ticker.Show` on a node shows them counting.

## Without virtual machines

The same control plane runs in the browser: as lab O7 of [Oberon Studio](02-oberon-studio.md), and with three machines on the page `/kube.html` of [Oberon Lab](04-oberon-lab.md). Its versions in the four 1979 languages are among the examples of [Ada Colors](01-ada-colors.md).
