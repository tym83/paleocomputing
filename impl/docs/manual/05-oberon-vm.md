# Oberon VM and Oberon Air

An Oberon VM is a virtual machine with Wirth's RISC5 processor, started by KubeVirt next to your Linux machines. It has its own disk, so what you save stays there after a restart.

The cluster needs two things from its administrator: the KubeVirt feature gate `Sidecar`, and the platform component of this catalog, which brings a `virt-launcher` image that knows the processor. INSTALL.md shows both.

## Order it

```yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: OberonVM
metadata:
  name: demo
spec:
  storageClass: replicated
```

Open the VNC console of the machine in the dashboard, or run `virtctl -n tenant-example vnc oberon-vm-demo`.

## The mouse

Oberon needs three mouse buttons. The middle button runs the command under the pointer. If you do not have one, hold Alt and click the left button. Ctrl and the left button give the right button, and Shift and the left button give both at once.

## Bounds checks in hardware

`hardware: chk` starts the machine with a processor that has the instruction `CHK`. The system on the disk runs on both processors. What the instruction saves is measured in lab O4 of [Oberon Studio](02-oberon-studio.md).

## Machines that talk

Project Oberon connected its stations by radio. Order an `OberonAir` named `lab`, and set `air: lab` in the machines that should hear each other. Inside the machines Wirth's module `Net` works unchanged: `Net.StartServer` on both, then `Net.SendMsg alice hello` on one of them.

`commands` is a list of Oberon commands that the machine runs at every start, separated by semicolons.
