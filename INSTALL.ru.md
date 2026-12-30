# Установка Paleocomputing

*English version: [INSTALL.md](INSTALL.md)*

[Что такое Paleocomputing](README.ru.md) · [Справочник](https://tym83.github.io/paleocomputing/manual/)

## Что вы получите

| Приложение | Что оно даёт | Cozystack | Любой Kubernetes | Ваш компьютер |
|---|---|---|---|---|
| Ada Colors | RED, GREEN, BLUE и YELLOW — четыре проекта, из которых выбирали язык Ада, с компиляторами и 31 упражнением в браузере | да | да | [на сайте](https://tym83.github.io/paleocomputing/red/labs.html) или в Docker |
| Oberon Studio | Компилятор Оберона, написанный Виртом, и процессор RISC5 в браузере, с семью упражнениями | да | да | [на сайте](https://tym83.github.io/paleocomputing/studio/) или в Docker |
| X8 Lab | Система THE Дейкстры на машине Electrologica X8 в браузере, с шестью упражнениями | да | да | [на сайте](https://tym83.github.io/paleocomputing/x8/lab.html) или в Docker |
| Oberon Lab | Вся система Оберон в браузере, на процессоре по описанию Вирта, с упражнениями и книгой | да | да | [на сайте](https://tym83.github.io/paleocomputing/oberon/lab.html) или в Docker |
| Language Pack | Один запуск программы на Обероне, RED, GREEN, BLUE или YELLOW в виде задания (Job) | да | да | в Docker |
| Handbook | Справочник с главой о каждом приложении или ваши собственные страницы | да | да | [на сайте](https://tym83.github.io/paleocomputing/manual/) |
| Oberon VM, Oberon Air | Рабочая станция Оберон как виртуальная машина и радио, которое связывает несколько таких станций | да | да, если есть KubeVirt | [в QEMU](qemu/GUIDE.ru.md) |
| X8 VM | X8 с системой THE как виртуальная машина | да | да, если есть KubeVirt | нет: та же машина есть в X8 Lab |
| Oberon Kube | Маленький Kubernetes из машин с Обероном | да | нет: он заказывает свои части из подключённого каталога; тот же control plane работает в упражнении O7 приложения Oberon Studio | [на сайте](https://tym83.github.io/paleocomputing/oberon/kube.html) |
| Workbench | Oberon Lab, Handbook и, если нужно, X8 Lab одним заказом | да | нет, по той же причине: установите их по отдельности | нет |

## В Cozystack

### Что понадобится

- Cozystack 1.7.1 или новее. Это первый релиз, в котором `cozypkg` проверяет подпись репозитория.
- Чтобы подключить каталог, нужны права администратора кластера Cozystack. Чтобы заказать приложение, нужен kubeconfig тенанта или роль `super-admin` в нём. Роли `admin` доступны только приложения из состава Cozystack.
- `cozypkg`, `kubectl` и [программа командной строки Flux](https://fluxcd.io/flux/installation/#install-the-flux-cli). `cozypkg` вызывает `flux`, чтобы скачать каталог.
- В квоте тенанта на каждое приложение с веб-страницей нужен лимит 0,5 CPU и 128 МиБ памяти. Handbook занимает 0,2 CPU и 64 МиБ, а Language Pack, пока работает его программа, 0,5 CPU и 512 МиБ. Диск этим приложениям не нужен.
- Для Oberon VM, X8 VM и Oberon Kube нужен KubeVirt, который Cozystack устанавливает сам, и том на 1 ГиБ для каждой машины. Машина с Обероном всё время полностью занимает одно ядро процессора своего узла.

### Где взять cozypkg

Linux, amd64. Для arm64 замените `amd64` во всех именах:

```sh
curl -fsSLO https://github.com/cozystack/cozystack/releases/download/v1.8.1/cozypkg-linux-amd64.tar.gz
curl -fsSLO https://github.com/cozystack/cozystack/releases/download/v1.8.1/cozypkg-checksums.txt
sha256sum --check --ignore-missing cozypkg-checksums.txt
tar -xzf cozypkg-linux-amd64.tar.gz cozypkg
sudo install cozypkg /usr/local/bin/
```

macOS с процессором Apple. Для Intel замените `arm64` на `amd64`:

```sh
curl -fsSLO https://github.com/cozystack/cozystack/releases/download/v1.8.1/cozypkg-darwin-arm64.tar.gz
curl -fsSLO https://github.com/cozystack/cozystack/releases/download/v1.8.1/cozypkg-checksums.txt
shasum -a 256 --check --ignore-missing cozypkg-checksums.txt
tar -xzf cozypkg-darwin-arm64.tar.gz cozypkg
sudo install cozypkg /usr/local/bin/
```

### Администратору: подключить каталог

Каталог состоит из двух репозиториев: языков и машин. Команда `tap` подключает репозиторий, но ничего не устанавливает:

```sh
cozypkg tap oci://ghcr.io/tym83/paleocomputing/languages:v0.1.25
cozypkg tap oci://ghcr.io/tym83/paleocomputing/machines:v0.1.25
```

Чтобы их приложения появились в каталоге каждого тенанта, создайте для каждого репозитория `Package`:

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

Команда `cozypkg add paleocomputing.languages paleocomputing.machines` создаёт такие же объекты, но спрашивает вариант каждого в терминале. Вариант один, поэтому нажмите Enter:

```
PackageSource: paleocomputing.languages
Available variants:
  1. default
Select variant [1]:
```

`cozypkg` 1.8.1 может спросить и о пакетах самой платформы, которые этому каталогу не нужны, например о `cozystack.keycloak`, и по нажатию Enter установит их. Если вы увидели такой вопрос, нажмите Ctrl-C: до последнего ответа ничего не создаётся. С манифестом `Package` вопросов не будет.

Каталог готов, когда готовы оба пакета, а вторая команда выводит одиннадцать приложений:

```sh
kubectl get package paleocomputing.languages paleocomputing.machines
kubectl get applicationdefinitions | grep -E 'ada-colors|oberon|x8|langpack|handbook|workbench'
```

После этого API-сервер Cozystack перезапускается, чтобы узнать о новых видах объектов; это занимает до трёх минут. Пока он не закончил, заказ может получить ответ `no matches for kind`. Дождитесь окончания:

```bash
until kubectl api-resources --api-group=apps.cozystack.io 2>/dev/null | grep oberon; do sleep 5; done
kubectl -n cozy-system rollout status deployment/cozystack-api
```

### Администратору: виртуальные машины с чужими процессорами

Пропустите этот раздел, если Oberon VM, X8 VM и Oberon Kube вам не нужны.

Для этих машин в KubeVirt надо изменить две вещи. Первая — включить функцию `Sidecar`. Посмотрите, какие функции уже включены, и сохраните их в списке, когда будете добавлять эту:

```sh
kubectl get package cozystack.kubevirt -o jsonpath='{.spec.components.kubevirt.values.extraFeatureGates}'
kubectl patch package cozystack.kubevirt --type merge \
  -p '{"spec":{"components":{"kubevirt":{"values":{"extraFeatureGates":["Sidecar"]}}}}}'
kubectl -n cozy-kubevirt get kubevirt kubevirt -o jsonpath='{.spec.configuration.developerConfiguration.featureGates}'
```

Этот пакет Cozystack записывает сам, поэтому после обновления платформы ещё раз выполните последнюю команду и проверьте, что функция осталась включённой.

Вторая — образ `virt-launcher`, в котором есть эмуляторы. **Это изменение затрагивает все виртуальные машины кластера.** KubeVirt переводит на новый образ каждую из них: те, что можно перенести на ходу, мигрируют, а остальные перезапускаются. Выберите подходящее время и подтвердите согласие аннотацией:

```sh
cozypkg tap oci://ghcr.io/tym83/paleocomputing/platform:v0.1.25
cozypkg add paleocomputing.platform --allow-privileged
kubectl -n cozy-kubevirt annotate kubevirt kubevirt paleocomputing.io/allow-workload-update=true
kubectl -n cozy-kubevirt get configmap kubevirt-paleo-launcher-status -o jsonpath='{.data.state}'
```

Когда последняя команда выведет `Applied`, машины можно заказывать.

### Тенанту: заказать приложение

Откройте в панели категорию **Paleocomputing**, выберите приложение, дайте ему имя и создайте его. У каждого параметра есть значение по умолчанию.

То же самое манифестом, для тенанта с именем `example`:

```yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: AdaColors
metadata:
  name: demo
  namespace: tenant-example
spec:
  language: green
```

Имена ресурсов складываются из имени приложения и имени заказа:

```sh
kubectl -n tenant-example wait deployment/ada-colors-demo --for=condition=Available --timeout=5m
kubectl -n tenant-example port-forward service/ada-colors-demo 8080:80
```

Чтобы перенаправить порт, здесь и дальше нужны права администратора платформы: ролям тенанта это не разрешено.

Откройте <http://localhost:8080/>. Ada Colors нужна общая память потоков, а браузер выделяет её только страницам с localhost или по https. Поэтому по адресу вида `http://10.0.0.5:8080/` это приложение не заработает.

Чтобы у приложения был собственный адрес, укажите в `host` имя, которое ведёт на ingress кластера. Для сертификата добавьте `clusterIssuer`, например `letsencrypt-prod`.

Что заказать дальше, рассказывает [справочник](https://tym83.github.io/paleocomputing/manual/): в нём есть манифест для каждого приложения.

### Обновить и удалить

Чтобы обновить каталог, администратор выполняет `cozypkg tap` с новой версией для каждого репозитория. Вместе с каталогом обновляются и уже работающие приложения. Диск виртуальной машины при этом сохраняется.

Тенант удаляет заказ в панели или командой

```sh
kubectl -n tenant-example delete adacolors.apps.cozystack.io demo
```

После удаления ничего не остаётся. Диск виртуальной машины удаляется вместе с ней.

Когда все заказы удалены, администратор может убрать и сам каталог:

```sh
cozypkg del paleocomputing.languages paleocomputing.machines paleocomputing.platform
cozypkg untap paleocomputing.languages
cozypkg untap paleocomputing.machines
cozypkg untap paleocomputing.platform
```

## В любом Kubernetes

### Приложения в браузере

Им нужны Helm 3.8 или новее и один неймспейс, а других прав не требуется:

```sh
helm install ada-colors oci://ghcr.io/tym83/paleocomputing/charts/ada-colors --version 0.1.25 \
  --namespace paleocomputing --create-namespace --wait
kubectl -n paleocomputing port-forward service/ada-colors 8080:80
```

Откройте <http://localhost:8080/>. Остальные приложения устанавливаются так же, а их сервисы называются по именам релизов Helm:

```sh
helm install oberon-studio oci://ghcr.io/tym83/paleocomputing/charts/oberon-studio --version 0.1.25 --namespace paleocomputing --create-namespace --wait
helm install x8-lab oci://ghcr.io/tym83/paleocomputing/charts/x8-lab --version 0.1.25 --namespace paleocomputing --create-namespace --wait
helm install oberon-lab oci://ghcr.io/tym83/paleocomputing/charts/oberon-lab --version 0.1.25 --namespace paleocomputing --create-namespace --wait
helm install handbook oci://ghcr.io/tym83/paleocomputing/charts/handbook --version 0.1.25 --namespace paleocomputing --create-namespace --wait
```

Параметры, описанные в справочнике, — это значения (values) чартов. Их список выводит команда `helm show values oci://ghcr.io/tym83/paleocomputing/charts/ada-colors --version 0.1.25`.

### Один запуск программы

Сохраните этот текст в файл `hello.yaml`:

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

В конце журнала будет строка `hello, RISC5`.

### Виртуальные машины

Для Oberon VM и X8 VM нужен [KubeVirt](https://kubevirt.io/user-guide/cluster_admin/installation/) версии v1.8.4 или v1.9.0. Его подготовка описана в шагах 1 и 2 руководства [«Оберон в своём KubeVirt»](kubevirt/GUIDE.ru.md): там включают функцию `Sidecar` и меняют образ `virt-launcher`. Там же показано, как вернуть всё обратно. После этих шагов выполните команды ниже, указав вместо `standard` класс хранения вашего кластера:

```sh
helm install wirth oci://ghcr.io/tym83/paleocomputing/charts/oberon-vm --version 0.1.25 \
  --namespace paleocomputing --create-namespace --set storageClass=standard
kubectl -n paleocomputing wait vm/oberon-vm-wirth --for=condition=Ready --timeout=20m
virtctl -n paleocomputing vnc oberon-vm-wirth
```

### Обновить и удалить

Команда `helm upgrade` с новым значением `--version` обновляет приложение. Команда `helm uninstall ada-colors --namespace paleocomputing` удаляет его вместе со всем, что оно создало.

## На вашем компьютере

Упражнения открываются [на сайте](https://tym83.github.io/paleocomputing/), устанавливать для них ничего не нужно. Те же страницы в Docker работают без сети:

```sh
docker run --rm -p 8080:8080 ghcr.io/tym83/paleocomputing/labs-web:v0.1.25
```

Откройте <http://localhost:8080/>. Это справочник со ссылками на все упражнения. Система Оберон находится в другом образе:

```sh
docker run --rm -p 8081:8080 ghcr.io/tym83/paleocomputing/oberon-web:v0.1.25
```

Откройте <http://localhost:8081/>.

Можно скомпилировать и запустить файл из текущего каталога: `Hello.Mod` из примера выше или программу на RED (`.red`), GREEN (`.grn`), BLUE (`.blu`) или YELLOW (`.yel`):

```sh
docker run --rm --volume "$PWD:/src:ro" ghcr.io/tym83/paleocomputing/oberon-run:v0.1.25 Hello.Mod -- Hello.World
docker run --rm --volume "$PWD:/src:ro" ghcr.io/tym83/paleocomputing/ada-colors-run:v0.1.25 hello.grn
```

Как запустить машину с Обероном в QEMU и открыть её экран по VNC, описано в [руководстве по QEMU](qemu/GUIDE.ru.md).

## Если что-то не работает

**`cozypkg tap` завершается с сообщением `exec: "flux": executable file not found in $PATH`.** Каталог скачивается программой `flux`. Установите её и повторите `tap`.

**У приложения нет пода.** Не хватает квоты неймспейса. Причина видна в событиях:

```console
$ kubectl -n tenant-example get events --field-selector reason=FailedCreate
... is forbidden: exceeded quota: q, requested: limits.cpu=500m, used: limits.cpu=0, limited: limits.cpu=300m
```

Освободите часть квоты или попросите администратора её увеличить.

**Ada Colors сообщает: «The browser gave no shared memory».** Страница открыта по http, и её адрес не localhost. Укажите `clusterIssuer` вместе с `host` или воспользуйтесь `kubectl port-forward`.

**Language Pack не завершается.** В программе ошибка, и задание запускает её второй раз. В журнале есть сообщение компилятора с указанием места:

```console
$ kubectl -n tenant-example logs job/langpack-hello
OR Compiler  18.4.2016
  compiling Hello
  pos 198 no END
  pos 204 period missing
compilation FAILED
```

**Виртуальная машина не готова, а состояние образа `virt-launcher` — `NeedsConsent`.** Администратор ещё не разрешил заменить образ. Состояние показывает эта команда:

```sh
kubectl -n cozy-kubevirt get configmap kubevirt-paleo-launcher-status -o jsonpath='{.data.state}'
```

Поставьте аннотацию из [раздела о виртуальных машинах](#администратору-виртуальные-машины-с-чужими-процессорами).

**Состояние остаётся `Rolling`.** Новому поду `virt-controller` не хватает места на узле: до конца замены он работает рядом со старым.

**`no matches for kind "VirtualMachine"`.** В кластере нет KubeVirt. Установите его или возьмите Oberon Lab, Oberon Studio или X8 Lab: им он не нужен.

**Оберон не отвечает на щелчок по команде.** Команды запускает средняя кнопка мыши. Если её нет, удерживайте Alt и нажмите левую кнопку.
