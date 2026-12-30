#!/bin/sh
# Packages the applications that plain Helm can install, for a registry of charts.
#
#   charts.sh <staged catalog> <version> <destination>
#
# The staged catalog is the output of stage.sh, with the images already pinned to
# the release. workbench and oberon-kube are left out: they order other
# applications through the artifacts of a connected catalog, which only Cozystack
# makes.
set -eu
catalog=${1:?} version=${2:?} out=${3:?}
mkdir -p "$out"
for chart in "$catalog"/languages/packages/apps/* "$catalog"/machines/packages/apps/*; do
  if grep -rq 'kind: HelmRelease' "$chart/templates"; then continue; fi
  helm package "$chart" --version "$version" --destination "$out" >/dev/null
  echo "  $(basename "$chart") $version"
done
