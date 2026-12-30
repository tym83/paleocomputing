# Oberon Lab

Oberon Lab runs the whole Oberon system of Niklaus Wirth and Jürg Gutknecht in the browser. The processor is not an emulator written by hand. It is Wirth's circuit description in Verilog, compiled to WebAssembly.

## Order it

```yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: OberonLab
metadata:
  name: demo
spec:
  host: lab.example.org
```

Without a host, use `kubectl -n tenant-example port-forward svc/oberon-lab-demo 8080:80` and open `/lab.html`. The page has exercises and a book of eight chapters. `/checks.html` compares a processor with and without the bounds check, and `/kube.html` connects three machines over a simulated radio.

## Change the processor

A change of the circuit needs Verilator, which does not run in a browser. The same application does it as a job:

```yaml
spec:
  web: false
  runner: true
  task: isa
  patch:
    - path: rtl/RISC5.v
      content: |
        (your version of the file)
```

The job puts your files over the project, builds the processor and runs its tests. The result is in the log of the job, and a failed test makes the job fail. The job asks for two processors and 2 GiB of memory.

To write Oberon programs without the windows of the system, take [Oberon Studio](02-oberon-studio.md).
