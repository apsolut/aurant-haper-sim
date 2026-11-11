# Kubernetes reference (not running in this demo)

The live simulator scales workers with **Fly Machines**. That is what you can press on `/app/control`. Kubernetes is documented here so an enterprise customer can see the same design — queue-depth autoscaling, a worker deploy, and a tight rollout — without us running a cluster for a demo (it would be too costly, and it would be dishonest to imply one is up).

What is live: Fly Machines API, cap 3 extra workers, auto-destroy within ~8 minutes, measured cold start in the UI.

What is reference: the manifests in this folder.

- `worker-deployment.yaml` — the swarm/eval worker.
- `hpa-keda.yaml` — KEDA ScaledObject on queue depth (Redis list or a metrics adapter). HPA is the fallback on CPU if KEDA is not installed.
- `values.yaml` — Helm values showing the same knobs (min/max replicas, scale-to-zero cooldown, SLO-adjacent pod disruption).

The application code does not change between Fly and Kubernetes. The worker image is the same; only the orchestrator is.
