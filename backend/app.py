from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pathlib import Path
import shutil

from rag import ask_sovra, reload_documents


app = FastAPI()


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


DOCUMENTS_DIR = Path(__file__).parent / "documents"
DOCUMENTS_DIR.mkdir(exist_ok=True)


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    question: str
    history: list[ChatMessage] = []


@app.get("/")
def home():
    return {
        "message": "SOVRA backend is running"
    }


@app.get("/documents")
def get_documents():

    files = []

    for file in DOCUMENTS_DIR.iterdir():

        if file.is_file():

            files.append({
                "name": file.name,
                "size": file.stat().st_size
            })

    return {
        "documents": files
    }


@app.post("/upload")
async def upload_document(
    file: UploadFile = File(...)
):

    if not file.filename:
        return {
            "success": False,
            "message": "No file selected"
        }


    allowed_extensions = {
        ".pdf",
        ".txt"
    }

    extension = Path(file.filename).suffix.lower()

    if extension not in allowed_extensions:

        return {
            "success": False,
            "message": "Only PDF and TXT files are supported"
        }


    destination = DOCUMENTS_DIR / Path(file.filename).name


    with destination.open("wb") as buffer:

        shutil.copyfileobj(
            file.file,
            buffer
        )


    try:

        reload_documents()

    except Exception as error:

        print("Indexing error:", error)

        return {
            "success": False,
            "message": f"File uploaded but indexing failed: {error}"
        }


    return {
        "success": True,
        "message": f"{file.filename} uploaded and indexed",
        "filename": file.filename
    }


@app.post("/chat")
def chat(request: ChatRequest):

    history = []

    for message in request.history:

        history.append({
            "role": message.role,
            "content": message.content
        })


    result = ask_sovra(
        request.question,
        history
    )


    return {
        "answer": result["answer"],
        "source": result["source"]
    }