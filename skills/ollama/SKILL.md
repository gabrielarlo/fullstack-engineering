---
name: ollama
description: Ollama: local/remote LLM and embedding models, nomic-embed-text, model roles, HTTP API, Docker host access. Use for LLM inference and embeddings.
compatibility: coding-agent
---

# Ollama

## Quick patterns

Pull and run:

```bash
ollama pull nomic-embed-text
ollama pull llama3.1
ollama serve
```

Generate:

```bash
curl http://localhost:11434/api/generate -d '{"model":"llama3.1","prompt":"hi"}'
```

Embeddings:

```bash
curl http://localhost:11434/api/embed -d '{"model":"nomic-embed-text","input":"hello"}'
```

From Docker container, reach host Ollama via `http://host.docker.internal:11434`.

## Pitfalls

- Ollama runs outside Docker; don't containerize it.
- Use `nomic-embed-text` for embeddings; match dimensions (768) in vector DB.
- Model roles: generative vs decision (Laya/Jev-style routing): hint agents accordingly.
- Warm models to avoid first-request latency.
- Pin model tags for reproducibility.
- Never run, pull or generate with a model unless the user explicitly asks in that turn (operator policy).
- On mac-m4 the models live on the PANDORA volume via `~/.ollama -> <storage>/OllamaModels`; `ollama create/pull` writes there.
