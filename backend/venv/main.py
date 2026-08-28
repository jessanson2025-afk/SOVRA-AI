from pathlib import Path

import numpy as np
import ollama


# -----------------------------
# READ DOCUMENT
# -----------------------------

document_path = (
    Path(__file__).parent
    / "documents"
    / "Pump_Maintenance_Guide.txt"
)

print("Reading document...")

text = document_path.read_text(encoding="utf-8")

print("Characters:", len(text))


# -----------------------------
# SPLIT INTO CHUNKS
# -----------------------------

def split_text(text, chunk_size=500, overlap=50):

    chunks = []

    start = 0

    while start < len(text):

        end = start + chunk_size

        chunk = text[start:end].strip()

        if chunk:
            chunks.append(chunk)

        start += chunk_size - overlap

    return chunks


print("Splitting text...")

chunks = split_text(text)

print("Total chunks:", len(chunks))


# -----------------------------
# CREATE EMBEDDING
# -----------------------------

def create_embedding(text):

    response = ollama.embed(
        model="nomic-embed-text",
        input=text
    )

    return np.array(
        response["embeddings"][0],
        dtype=np.float32
    )


# -----------------------------
# COSINE SIMILARITY
# -----------------------------

def cosine_similarity(a, b):

    return np.dot(a, b) / (
        np.linalg.norm(a) * np.linalg.norm(b)
    )


# -----------------------------
# EMBED DOCUMENT CHUNKS
# -----------------------------

print("\nCreating embeddings...")

chunk_embeddings = []

for i, chunk in enumerate(chunks):

    print(
        f"Embedding chunk {i + 1}/{len(chunks)}"
    )

    embedding = create_embedding(chunk)

    chunk_embeddings.append(embedding)


print("\nAll embeddings created.")


# -----------------------------
# TEST QUESTION
# -----------------------------

question = (
    "What should I check if the pump "
    "has excessive vibration?"
)

print("\nQuestion:")
print(question)


question_embedding = create_embedding(question)


# -----------------------------
# SEARCH
# -----------------------------

scores = []

for i, embedding in enumerate(chunk_embeddings):

    score = cosine_similarity(
        question_embedding,
        embedding
    )

    scores.append((score, i))


scores.sort(reverse=True)


# -----------------------------
# DISPLAY RESULTS
# -----------------------------

print("\n========== SEARCH RESULTS ==========")

for rank, (score, index) in enumerate(scores[:2]):

    print(f"\nRESULT {rank + 1}")

    print(
        "Similarity:",
        round(float(score), 4)
    )

    print("\n" + chunks[index])