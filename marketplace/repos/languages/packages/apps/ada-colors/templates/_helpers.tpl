{{- /* The three browser labs (ada-colors, oberon-studio, x8-lab) share the files of
     templates/ byte for byte; tools/check.py compares them. What differs is in
     Chart.yaml and values.yaml. */}}
{{- define "lab.labels" -}}
app.kubernetes.io/name: {{ .Chart.Name }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{- /* The page that opens at /: the annotation of Chart.yaml for the chosen start. */}}
{{- define "lab.start" -}}
{{- $page := index .Chart.Annotations (printf "paleocomputing.io/page-%s" .Values.start) -}}
{{- $page | required (printf "%s: no page for start: %s" .Chart.Name .Values.start) -}}
{{- with .Values.language }}?open={{ . }}{{ end -}}
{{- end }}
