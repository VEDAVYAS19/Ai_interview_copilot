import os
from typing import Dict, List

from app.core.config import PINECONE_API_KEY, PINECONE_INDEX_NAME

_INDEX_CACHE = None


def _get_index():
    global _INDEX_CACHE
    if _INDEX_CACHE is not None:
        return _INDEX_CACHE

    try:
        from pinecone import Pinecone
    except ModuleNotFoundError as exc:
        raise RuntimeError("Pinecone SDK is not installed. Run: pip install pinecone==5.4.2") from exc

    api_key = (PINECONE_API_KEY or os.getenv("PINECONE_API_KEY", "")).strip()
    index_name = (PINECONE_INDEX_NAME or os.getenv("PINECONE_INDEX_NAME", "")).strip()

    if not api_key or not index_name:
        raise RuntimeError("Pinecone is not configured. Set PINECONE_API_KEY and PINECONE_INDEX_NAME.")

    pc = Pinecone(api_key=api_key)
    listed = pc.list_indexes()
    available = set()
    try:
        available = set(listed.names())
    except Exception:
        try:
            for item in listed:
                if isinstance(item, dict) and item.get("name"):
                    available.add(item["name"])
        except Exception:
            available = set()
    if index_name not in available:
        raise RuntimeError(f"Pinecone index '{index_name}' was not found.")

    _INDEX_CACHE = pc.Index(index_name)
    return _INDEX_CACHE


def _vector_id(user_id: int, resume_id: int, chunk_index: int) -> str:
    return f"u{user_id}:r{resume_id}:c{chunk_index}"


def store_chunks_in_pinecone(
    user_id: int,
    resume_id: int,
    chunks: List[str],
    embeddings: List[List[float]],
    batch_size: int = 100,
):
    if len(chunks) != len(embeddings):
        raise RuntimeError("Chunks and embeddings length mismatch.")

    index = _get_index()
    vectors = []

    for i, (chunk_text, embedding) in enumerate(zip(chunks, embeddings)):
        vectors.append(
            {
                "id": _vector_id(user_id, resume_id, i),
                "values": embedding,
                "metadata": {
                    "user_id": str(user_id),
                    "resume_id": str(resume_id),
                    "chunk_index": i,
                    "chunk_text": chunk_text,
                },
            }
        )

    for start in range(0, len(vectors), batch_size):
        index.upsert(vectors=vectors[start : start + batch_size])


def query_pinecone(user_id: int, query_embedding: List[float], top_k: int = 3) -> List[Dict]:
    index = _get_index()
    response = index.query(
        vector=query_embedding,
        top_k=top_k,
        include_metadata=True,
        filter={"user_id": {"$eq": str(user_id)}},
    )

    matches = []
    for item in (response.get("matches") or []):
        metadata = item.get("metadata") or {}
        text = metadata.get("chunk_text")
        if not text:
            continue
        matches.append(
            {
                "content": text,
                "score": float(item.get("score", 0.0)),
            }
        )

    return matches


def delete_user_vectors(user_id: int):
    index = _get_index()
    index.delete(filter={"user_id": {"$eq": str(user_id)}})
