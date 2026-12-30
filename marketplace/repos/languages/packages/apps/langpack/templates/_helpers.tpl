{{- define "langpack.labels" -}}
app.kubernetes.io/name: langpack
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
paleocomputing.io/language: {{ .Values.language | quote }}
{{- end }}

{{- define "langpack.selector" -}}
app.kubernetes.io/name: langpack
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}

{{- /* One container definition for both modes: there is no reason for them to diverge. */ -}}
{{- define "langpack.container" -}}
name: runtime
image: {{ .Values.image | quote }}
{{- with .Values.command }}
command: {{ toJson . }}
{{- end }}
{{- with .Values.args }}
args: {{ toJson . }}
{{- end }}
workingDir: {{ .Values.workdir | quote }}
{{- if eq .Values.mode "service" }}
ports:
  - name: http
    containerPort: {{ .Values.port }}
{{- end }}
resources:
  requests:
    cpu: {{ .Values.resources.cpu | quote }}
    memory: {{ .Values.resources.memory | quote }}
  limits:
    cpu: {{ .Values.resources.cpu | quote }}
    memory: {{ .Values.resources.memory | quote }}
securityContext:
  allowPrivilegeEscalation: false
  readOnlyRootFilesystem: true
  capabilities:
    drop: ["ALL"]
volumeMounts:
  - name: work
    mountPath: {{ .Values.workdir | quote }}
  - name: tmp
    mountPath: /tmp
{{- if include "langpack.program" . | fromJsonArray }}
  - name: src
    mountPath: {{ .Values.srcdir | quote }}
    readOnly: true
{{- end }}
{{- end }}

{{- define "langpack.volumes" -}}
- name: work
  emptyDir: {}
- name: tmp
  emptyDir: {}
{{- if include "langpack.program" . | fromJsonArray }}
- name: src
  configMap:
    name: {{ .Release.Name }}-program
{{- end }}
{{- end }}

{{- /* The sources as JSON. An order without any settings would have nothing to
run and fail, so the Oberon environment gets a program that says hello. Any
other image, command or argument is left as it was given. */ -}}
{{- define "langpack.program" -}}
{{- $v := .Values }}
{{- if or $v.program $v.command $v.args (ne $v.mode "job") (not (contains "/oberon-run" $v.image)) }}
{{- toJson ($v.program | default list) }}
{{- else }}
{{- toJson (list (dict "path" "Hello.Mod" "content" (.Files.Get "files/Hello.Mod"))) }}
{{- end }}
{{- end }}
