---
"create-thexjs-app": patch
---

Roll back a scaffold that fails part-way. The copy, finalize and write steps now run inside a try/catch that removes the half-written project directory (or only empties it when it already existed) and reports which step failed, so an `EACCES`, `ENOSPC` or path-length error no longer leaves a directory that the "already exists and is not empty" check refuses to reuse on retry.
