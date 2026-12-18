---
name: chroma
description: Chroma vector database: collections, embeddings, Ollama nomic-embed-text, query, persistence, metadata filtering. Use for vector search and RAG storage.
compatibility: coding-agent
---

# Chroma

## Quick patterns

Persistent client + collection:

```python
import chromadb
from chromadb.utils.embedding_functions import OllamaEmbeddingFunction

client = chromadb.PersistentClient(path="./chroma")
ef = OllamaEmbeddingFunction(model_name="nomic-embed-text", url="http://localhost:11434")
col = client.get_or_create_collection("docs", embedding_function=ef)

col.add(ids=["1"], documents=["hello world"], metadatas=[{"source": "a"}])
res = col.query(query_texts=["greeting"], n_results=5)
```

Metadata filter:

```python
col.query(query_texts=["x"], where={"source": "a"}, n_results=5)
```

## Pitfalls

- Run Ollama outside Docker (host) and point Chroma/clients at it.
- Keep embedding model consistent between ingest and query.
- Persist data dir; ephemeral client loses data on restart.
- Batch large inserts; avoid one-by-one.
- Delete/recreate collection when changing embedding dimensions.
