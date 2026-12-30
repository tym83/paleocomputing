#!/usr/bin/env bash
# The browser labs in a tenant of a real Cozystack, before their image is
# published: HelmReleases of ada-colors, oberon-studio and of a workbench that
# orders x8-lab and the handbook, from this tree. It creates nothing outside of
# the tenant's namespace.
#
#   sandbox-labs-e2e.sh up      serve the charts and the pages, order everything
#   sandbox-labs-e2e.sh check   what each application answers
#   sandbox-labs-e2e.sh down    remove the applications, wait until nothing is left
#   sandbox-labs-e2e.sh clean   the same, and the pod with the files
#
#   TENANT          namespace of the tenant
#   TENANT_KUBECTL  kubectl for the cluster, with --context
#   SITE            the pages as a tar.gz, from the image:
#                   docker run --rm labs-web tar -czf - -C /usr/share/nginx/html . > site.tgz
#
# There is no tap in a tenant: a pod serves the charts, and ExternalArtifacts in
# the tenant's namespace announce them. Three things differ from the published
# charts: an init container unpacks the pages onto the stock nginx, the limits of
# the processor are lower, because the quota of the sandbox is shared, and every
# release asks for a controller of tenants: the platform's own helm-controller
# looks for all artifacts in its own pod and answers "artifact not found" for ours.
set -euo pipefail
: "${TENANT:?}" "${TENANT_KUBECTL:?}"
root=$(cd "$(dirname "$0")/.." && pwd)
MARK=app.kubernetes.io/part-of=paleocomputing-catalog
FILES=paleo-artifacts
NGINX=nginxinc/nginx-unprivileged:1.29-alpine
work=$(mktemp -d)
pf=()
fails=0
trap '[ ${#pf[@]} -eq 0 ] || kill "${pf[@]}" 2>/dev/null || true; rm -rf "$work"' EXIT
read -ra kc <<<"$TENANT_KUBECTL"
tenant() { "${kc[@]}" -n "$TENANT" "$@"; }
ok() { echo "  ok   $*"; }
fail() { echo "  FAIL $*"; fails=$((fails + 1)); }

# <component>=<repository> of every chart that is ordered
CHARTS="ada-colors=languages oberon-studio=languages x8-lab=machines handbook=machines workbench=machines"
RELEASES="paleo-ada-colors paleo-oberon-studio paleo-workbench paleo-workbench-x8-lab paleo-workbench-manual"

stage() {
	"$root/tools/stage.sh" "$work/staged" machines languages >/dev/null
	python3 - "$work/staged" "http://$FILES.$TENANT.svc/site.tgz" "$NGINX" <<'PY'
import pathlib, sys
root, site, nginx = pathlib.Path(sys.argv[1]), sys.argv[2], sys.argv[3]
init = f"""      initContainers:
        - name: sandbox-pages
          image: {nginx}
          command: [/bin/sh, -ec, "wget -qO- {site} | tar -xz -C /files"]
          resources: {{requests: {{cpu: 10m, memory: 32Mi}}, limits: {{cpu: 40m, memory: 64Mi}}}}
          securityContext: {{allowPrivilegeEscalation: false, capabilities: {{drop: [ALL]}}}}
          volumeMounts: [{{name: sandbox-pages, mountPath: /files}}]
"""
def edit(path, *pairs):
    text = path.read_text()
    for a, b in pairs:
        if a not in text:
            sys.exit(f"{path}: no {a!r}")
        text = text.replace(a, b, 1)
    path.write_text(text)
for chart, cpu in (("languages/packages/apps/ada-colors", "500m"), ("languages/packages/apps/oberon-studio", "500m"),
                   ("machines/packages/apps/x8-lab", "500m"), ("machines/packages/apps/handbook", "200m")):
    image = "{{ .Values.image | quote }}" if "handbook" not in chart else \
        "{{ .Values.image | default (ternary .Values.baseImage .Values.catalogImage (not (empty .Values.pages))) | quote }}"
    edit(root / chart / "templates/web.yaml", ("      containers:\n", init + "      containers:\n"), (f"image: {image}", f"image: {nginx}"),
         ("          volumeMounts:\n", "          volumeMounts:\n            - { name: sandbox-pages, mountPath: /usr/share/nginx/html, readOnly: true }\n"),
         ("      volumes:\n", "      volumes:\n        - { name: sandbox-pages, emptyDir: {} }\n"), (f"limits:   {{ cpu: {cpu}", "limits:   { cpu: 40m"))
edit(root / "machines/packages/apps/workbench/templates/_helpers.tpl", ("app.kubernetes.io/name: workbench\n",
     "app.kubernetes.io/name: workbench\nsharding.fluxcd.io/key: tenants\n"))
PY
}

serve() {
	if ! tenant get pod "$FILES" >/dev/null 2>&1; then
		tenant apply -f - >/dev/null <<-YAML
			apiVersion: v1
			kind: Pod
			metadata: {name: $FILES, labels: {app.kubernetes.io/name: $FILES, app.kubernetes.io/part-of: paleocomputing-catalog}}
			spec:
			  automountServiceAccountToken: false
			  terminationGracePeriodSeconds: 1
			  securityContext: {runAsNonRoot: true, runAsUser: 101, fsGroup: 101, seccompProfile: {type: RuntimeDefault}}
			  containers:
			    - name: files
			      image: $NGINX
			      ports: [{containerPort: 8080}]
			      resources: {requests: {cpu: 5m, memory: 16Mi}, limits: {cpu: 40m, memory: 64Mi}}
			      securityContext: {allowPrivilegeEscalation: false, capabilities: {drop: [ALL]}}
			      volumeMounts: [{name: files, mountPath: /usr/share/nginx/html}]
			  volumes: [{name: files, emptyDir: {}}]
			---
			apiVersion: v1
			kind: Service
			metadata: {name: $FILES, labels: {app.kubernetes.io/part-of: paleocomputing-catalog}}
			spec:
			  selector: {app.kubernetes.io/name: $FILES}
			  ports: [{port: 80, targetPort: 8080}]
		YAML
		tenant wait --for=condition=Ready "pod/$FILES" --timeout=2m >/dev/null
	fi
	# An exec that is cut off reports success, so the checksum decides.
	local want
	want=$(sha256sum <"${SITE:?}")
	for _ in 1 2 3 4 5; do
		[ "$(tenant exec "$FILES" -- sh -c 'sha256sum </usr/share/nginx/html/site.tgz' 2>/dev/null)" = "$want" ] && break
		cp "$SITE" "$work/site.tgz"
		tar -cf - -C "$work" site.tgz | tenant exec -i "$FILES" -- tar -xf - -C /usr/share/nginx/html || true
	done
	[ "$(tenant exec "$FILES" -- sh -c 'sha256sum </usr/share/nginx/html/site.tgz')" = "$want" ] || { echo "the pages did not arrive whole" >&2; exit 1; }
	local pair component repo digest now
	mkdir -p "$work/files"
	for pair in $CHARTS; do
		component=${pair%=*} repo=${pair#*=}
		tar -czf "$work/files/$component.tgz" -C "$work/staged/$repo/packages/apps" "$component"
	done
	tar -cf - -C "$work/files" . | tenant exec -i "$FILES" -- tar -xf - -C /usr/share/nginx/html
	now=$(date -u +%Y-%m-%dT%H:%M:%SZ)
	for pair in $CHARTS; do
		component=${pair%=*} repo=${pair#*=}
		digest=sha256:$(sha256sum "$work/files/$component.tgz" | cut -d' ' -f1)
		tenant apply -f - >/dev/null <<-YAML
			apiVersion: source.toolkit.fluxcd.io/v1
			kind: ExternalArtifact
			metadata: {name: paleocomputing-$repo-default-$component, labels: {app.kubernetes.io/part-of: paleocomputing-catalog}}
			spec: {}
		YAML
		tenant patch externalartifact "paleocomputing-$repo-default-$component" --subresource=status --type=merge -p \
			"{\"status\":{\"artifact\":{\"url\":\"http://$FILES.$TENANT.svc/$component.tgz\",\"path\":\"$component.tgz\",\"digest\":\"$digest\",\"revision\":\"sandbox@$digest\",\"lastUpdateTime\":\"$now\",\"size\":$(stat -c %s "$work/files/$component.tgz")},\"conditions\":[{\"type\":\"Ready\",\"status\":\"True\",\"reason\":\"Sandbox\",\"message\":\"sandbox-labs-e2e.sh\",\"lastTransitionTime\":\"$now\"}]}}" >/dev/null
	done
}

# order <release> <artifact> <values as JSON>: what cozystack-engine makes of an application
order() {
	tenant apply -f - >/dev/null <<-YAML
		apiVersion: helm.toolkit.fluxcd.io/v2
		kind: HelmRelease
		metadata: {name: $1, labels: {app.kubernetes.io/part-of: paleocomputing-catalog, sharding.fluxcd.io/key: tenants}}
		spec:
		  chartRef: {kind: ExternalArtifact, name: $2, namespace: $TENANT}
		  interval: 10m
		  timeout: 5m
		  install: {strategy: {name: RetryOnFailure}}
		  values: $3
	YAML
}

up() {
	stage && serve
	order paleo-ada-colors paleocomputing-languages-default-ada-colors '{"language": "green"}'
	order paleo-oberon-studio paleocomputing-languages-default-oberon-studio '{"start": "editor"}'
	order paleo-workbench paleocomputing-machines-default-workbench "{\"machine\": false, \"x8Lab\": true, \"artifactNamespace\": \"$TENANT\"}"
	local r t0=$SECONDS
	for r in $RELEASES; do
		for _ in $(seq 60); do tenant get helmrelease "$r" >/dev/null 2>&1 && break; sleep 1; done
		if tenant wait --for=condition=Ready "helmrelease/$r" --timeout=6m >/dev/null; then ok "$r is ready after $((SECONDS - t0)) s"
		else fail "$r: $(tenant get helmrelease "$r" -o jsonpath='{.status.conditions[?(@.type=="Ready")].message}')"; fi
	done
}

answers() { # <service> <where / leads> <text of the page>
	local port headers
	port=$(python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1])')
	tenant port-forward "svc/$1" "$port:80" >/dev/null 2>&1 &
	pf+=($!)
	for _ in $(seq 50); do curl -so /dev/null "http://127.0.0.1:$port/" && break; sleep 0.2; done
	headers=$(curl -si "http://127.0.0.1:$port/")
	grep -qF "Location: $2" <<<"$headers" && ok "$1: / opens $2" || fail "$1: / answers $headers"
	curl -sL "http://127.0.0.1:$port/" | grep -qF "$3" && ok "$1: the page is there" || fail "$1: the page has no $3"
	[ "$1" = paleo-workbench-manual ] || { grep -qi "embedder-policy: require-corp" <<<"$headers" && ok "$1: isolated" || fail "$1: not isolated"; }
}

check() {
	answers paleo-ada-colors "/red/labs.html?open=green" "Labs: RED, GREEN"
	answers paleo-oberon-studio "/studio/#own" "Oberon studio"
	answers paleo-workbench-x8-lab "/x8/lab.html" "X8 lab"
	answers paleo-workbench-manual "/manual/" "Oberon Kube"
}

down() {
	tenant delete helmrelease paleo-ada-colors paleo-oberon-studio paleo-workbench --ignore-not-found --wait >/dev/null
	local left=x
	for _ in $(seq 60); do
		left=$(tenant get helmrelease,deployment,service,configmap,pod -o name | grep '/paleo-' | grep -v "/$FILES\$" || true)
		[ -z "$left" ] && break
		sleep 2
	done
	[ -z "$left" ] && ok "nothing is left" || fail "left: $left"
}

case ${1:-} in
up) up ;;
check) check ;;
down) down ;;
clean) down; tenant delete externalartifact,pod,service -l "$MARK" >/dev/null ;;
*) echo "usage: $0 up|check|down|clean" >&2; exit 64 ;;
esac
echo "$fails failed"
[ "$fails" -eq 0 ]
