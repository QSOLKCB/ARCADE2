# Contributor rules

- Reuse VANILLAJS and audited donors before writing equivalent mechanisms. Compare existing public exports and dependency closure first.
- Bun for tooling and tests; native HTML/CSS/JS at runtime. Avoid mandatory npm dependencies, Docker, cloud services and remote runtime imports. Use uv for optional Python tooling.
- Pin source commits, inspect actual source and licence text at each pin, audit transitive dependencies and assets. Root licence is not file-level permission. Record source path, Git blob, SHA-256, original notice, exact modifications, selected closure and tests before admission. Retain licences and notices.
- MIT/BSD/Apache-2.0/ISC/Zlib candidates may be admitted after audit. CC0 requires rights verification; MPL requires separate file-level obligations review; GPL/AGPL reference-only by policy; unknown/proprietary code and assets excluded.
- CPU fixed-tick simulation authoritative; renderer reads a snapshot. No claims of cross-runtime or cross-GPU bit equality without evidence.
- Preserve keyboard-only flow for action gameplay, optional mouse aim, controller and touch where appropriate. RTS uses mouse naturally; no repetitive command spam required.
- Distinguish automated correctness from owner feel, performance and hardware tests. Record exact commit, artifact SHA-256, commands, results and limitations.
- No silent releases, deployment, merges, game modifications or upstream promotion. Separate PRs for ARCADE2, Games2 and VANILLAJS. Owner approval required before promotion.
