# Handbook and Workbench

The application Handbook serves a manual inside the cluster. If you order it without any settings, it serves the book that you are reading.

```yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: Handbook
metadata:
  name: course
spec:
  title: Notes for the course
  pages:
    - name: first-week
      title: The first week
      body: |
        Order an Ada Colors and do labs g1 to g3.
```

With `pages` it serves your own text instead, and with `image` a site that you have built into an image, in `/usr/share/nginx/html`.

A Workbench orders two applications at once: an [Oberon Lab](04-oberon-lab.md) and a Handbook next to it. `x8Lab: true` adds an [X8 Lab](03-x8-lab.md). Deleting the Workbench removes all of them.
