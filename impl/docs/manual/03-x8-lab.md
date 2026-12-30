# X8 Lab

The Electrologica X8 was a Dutch computer of 1965. Edsger Dijkstra's group in Eindhoven wrote the THE multiprogramming system for it. That is where semaphores and the design of a system in layers come from. The original text of THE is not known to survive. The one here was written again in the machine code of the X8 from Dijkstra's papers.

X8 Lab gives you that program, the assembler and the machine in a browser page. You change THE, the assembler makes a paper tape, and the X8 reads the tape and starts.

## Order it

```yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: X8Lab
metadata:
  name: demo
spec:
  start: labs
  host: x8.example.org
```

Without a host, use `kubectl -n tenant-example port-forward svc/x8-lab-demo 8080:80`. The first run loads Python for the assembler, about 5 MB compressed. Assembling THE takes about ten seconds in the browser.

## The labs

There are six labs with 14 tasks. The first is a program for the bare machine, without any system. The others change THE: fewer pages of core, a system call from a lower layer to a higher one, another time slice, another operator.

Lab X3 shows why Dijkstra put the message interpreter above the segment controller. Set `layerbreak = 1`, and the machine waits for ever: each of the two layers needs the other one first.

The time of the machine is virtual. 150 seconds of the X8 pass in a few seconds of yours, and every run with the same input prints the same text.

## The live machine

`start: machine` opens the machine at its real speed, with the teleprinter, the line printer and the pages of core as they change. Type `pm2 12` when the program asks how many squares to print.

A machine that stays in the cluster and that several people can open is an [X8 VM](07-x8-vm.md).
