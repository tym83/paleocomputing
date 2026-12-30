# Oberon Studio

Oberon Studio is a page where you write a module in Oberon-07, compile it and run it. The compiler is Niklaus Wirth's own, and it is itself an Oberon program. It runs on an emulator of RISC5, the processor that Wirth designed for the 2013 edition of Project Oberon.

## Order it

```yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: OberonStudio
metadata:
  name: demo
spec:
  start: labs
  host: oberon.example.org
```

Plain http is enough for this application. Without a host, open it with `kubectl -n tenant-example port-forward svc/oberon-studio-demo 8080:80`.

## Run a module

`start: editor` opens a small module of your own. Its command is `Own.Add 2 3`: the name of the module, the name of an exported procedure and its parameters. The button Run compiles the module and calls the command. The button Machine code lists the instructions that the compiler made.

The line next to the buttons counts processor cycles. The model of the processor gives the same number on every computer, so you can compare two versions of a program.

## Four compilers

The list Compiler chooses how an array index is checked.

| Compiler | The check |
|---|---|
| A | there is none |
| B | a comparison and a branch, as Wirth's compiler makes it |
| E | one instruction, `CHK`, which this project added to the processor |
| F | `CHK`, and `IDX` for arrays whose length is known only at run time |

A benchmark that sorts numbers and multiplies matrices takes 53.8 million cycles with A, 59.5 million with B and 56.7 million with E. On a benchmark with open arrays, B and E take 41.2 million cycles and F takes 30.2 million.

## The labs

Seven labs with 22 tasks go from the first exported procedure to a control loop. Lab O6 is a neural language model of 42,852 parameters, trained on *Alice in Wonderland* and written in Oberon. Lab O7 is the control plane of a small Kubernetes, also in Oberon.
