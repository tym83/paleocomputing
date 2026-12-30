[English version](09-handbook.md)

# Handbook и Workbench

Приложение Handbook открывает справочник внутри кластера. Если заказать его без параметров, это будет книга, которую вы сейчас читаете.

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

Если указать `pages`, вместо неё будет ваш собственный текст, а если указать `image`, то сайт, который вы заранее собрали в образ, в каталог `/usr/share/nginx/html`.

Workbench заказывает сразу два приложения: [Oberon Lab](04-oberon-lab.ru.md) и рядом с ним Handbook. Параметр `x8Lab: true` добавляет к ним [X8 Lab](03-x8-lab.ru.md). Вместе с Workbench удаляются и все его части.
