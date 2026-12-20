# Security

Report security issues privately through GitHub's private vulnerability reporting if it is enabled. If unavailable, contact the repository owner without posting secrets or exploit details in a public issue.

Faultline is a static app. It does not have accounts, telemetry or a remote execution service. Drafts and progress stay in local browser storage unless exported.

The browser worker and local CLI execute learner-authored code. A worker and a time limit are not a security sandbox. Run only your own trusted code. Do not add a public execution endpoint without a separate threat model, network isolation, process/container resource controls and review.

Production hosting configurations restrict browser connections and scripts. Development uses a loopback-only Vite server. Keep dependencies updated.
