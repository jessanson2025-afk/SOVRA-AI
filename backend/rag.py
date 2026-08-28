from pathlib import Path

import numpy as np
import ollama

from pypdf import PdfReader


DOCUMENTS_DIR = Path(__file__).parent / "documents"


chunks = []
embeddings = []
sources = []


# --------------------------------
# READ DOCUMENT
# --------------------------------

def read_document(path):

    extension = path.suffix.lower()


    if extension == ".pdf":

        reader = PdfReader(path)

        text = ""

        for page_number, page in enumerate(reader.pages, start=1):

            page_text = page.extract_text()

            if page_text:

                text += (
                    f"\n[Page {page_number}]\n"
                    f"{page_text}"
                )

        return text


    if extension == ".txt":

        return path.read_text(
            encoding="utf-8",
            errors="ignore"
        )


    return ""


# --------------------------------
# SPLIT TEXT
# --------------------------------

def split_text(
    text,
    chunk_size=500,
    overlap=50
):

    result = []

    start = 0

    while start < len(text):

        end = start + chunk_size

        chunk = text[start:end].strip()

        if chunk:
            result.append(chunk)

        start += chunk_size - overlap


    return result


# --------------------------------
# EMBEDDING
# --------------------------------

def create_embedding(text):

    response = ollama.embed(
        model="nomic-embed-text",
        input=text
    )

    return np.array(
        response["embeddings"][0],
        dtype=np.float32
    )


# --------------------------------
# SIMILARITY
# --------------------------------

def cosine_similarity(a, b):

    denominator = (
        np.linalg.norm(a)
        * np.linalg.norm(b)
    )

    if denominator == 0:
        return 0

    return np.dot(a, b) / denominator


# --------------------------------
# LOAD ALL DOCUMENTS
# --------------------------------

def reload_documents():

    global chunks
    global embeddings
    global sources


    print("\n==============================")
    print("REBUILDING KNOWLEDGE BASE")
    print("==============================")


    chunks = []
    embeddings = []
    sources = []


    files = [
        file
        for file in DOCUMENTS_DIR.iterdir()
        if file.is_file()
        and file.suffix.lower() in [".pdf", ".txt"]
    ]


    print(
        f"Documents found: {len(files)}"
    )


    for file in files:

        print(
            f"\nReading: {file.name}"
        )


        try:

            text = read_document(file)

        except Exception as error:

            print(
                f"Could not read {file.name}: {error}"
            )

            continue


        if not text.strip():

            print(
                f"No text found in {file.name}"
            )

            continue


        document_chunks = split_text(text)


        print(
            f"Chunks: {len(document_chunks)}"
        )


        for chunk in document_chunks:

            try:

                embedding = create_embedding(
                    chunk
                )

                chunks.append(chunk)

                embeddings.append(
                    embedding
                )

                sources.append(
                    file.name
                )

            except Exception as error:

                print(
                    "Embedding error:",
                    error
                )


    print(
        f"\nTotal chunks indexed: {len(chunks)}"
    )

    print("==============================\n")


# --------------------------------
# INITIAL LOAD
# --------------------------------

reload_documents()


# --------------------------------
# ASK SOVRA
# --------------------------------

def ask_sovra(
    question,
    history=None
):

    if history is None:
        history = []


    if not chunks:

        return {
            "answer":
                "The knowledge base is empty. Please upload a maintenance document first.",
            "source":
                "No documents indexed"
        }


    # --------------------------------
    # QUESTION EMBEDDING
    # --------------------------------

    question_embedding = create_embedding(
        question
    )


    # --------------------------------
    # SEARCH
    # --------------------------------

    results = []


    for index, embedding in enumerate(
        embeddings
    ):

        score = cosine_similarity(
            question_embedding,
            embedding
        )


        results.append(
            (
                score,
                index
            )
        )


    results.sort(
        reverse=True
    )


    # Top results
    best_results = results[:3]


    # --------------------------------
    # CONTEXT
    # --------------------------------

    context = ""

    selected_sources = []


    for score, index in best_results:

        context += (
            f"\n--- DOCUMENT ---\n"
        )

        context += chunks[index]

        context += "\n"


        source = sources[index]

        if source not in selected_sources:

            selected_sources.append(
                source
            )


    # --------------------------------
    # HISTORY
    # --------------------------------

    conversation = ""


    for message in history[-6:]:

        role = message.get(
            "role",
            "user"
        )

        content = message.get(
            "content",
            ""
        )


        if role == "user":

            conversation += (
                f"User: {content}\n"
            )


        elif role == "ai":

            conversation += (
                f"SOVRA AI: {content}\n"
            )


    # --------------------------------
    # SOURCE STRING
    # --------------------------------

    if selected_sources:

        source_text = ", ".join(
            selected_sources
        )

    else:

        source_text = (
            "Knowledge Base"
        )


    # --------------------------------
    # PROMPT
    # --------------------------------

    prompt = f"""
You are SOVRA, a private industrial
maintenance AI assistant.

Answer the user's question using the
maintenance documents provided below.

IMPORTANT RULES:

1. Use information from the documents.
2. Do not invent technical information.
3. If the documents do not contain the answer,
   say that the information is not available
   in the knowledge base.
4. Use previous conversation when answering
   follow-up questions.
5. Give complete sentences.
6. Do not stop halfway through an answer.
7. For physical maintenance, mention relevant
   safety precautions.
8. Keep the response practical and concise.

==============================
KNOWLEDGE BASE
==============================

{context}

==============================
PREVIOUS CONVERSATION
==============================

{conversation}

==============================
CURRENT QUESTION
==============================

{question}

==============================
ANSWER
==============================
"""


    # --------------------------------
    # QWEN
    # --------------------------------

    response = ollama.chat(

        model="qwen2.5:3b",

        messages=[
            {
                "role": "user",
                "content": prompt
            }
        ],

        options={
            "num_predict": 350
        }
    )


    return {

        "answer":
            response["message"]["content"],

        "source":
            source_text
    }