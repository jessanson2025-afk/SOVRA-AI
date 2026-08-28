from pathlib import Path
from pypdf import PdfReader


def extract_text_from_pdf(pdf_path):

    reader = PdfReader(pdf_path)

    text = ""

    for page in reader.pages:

        page_text = page.extract_text()

        if page_text:
            text += page_text + "\n"

    return text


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


pdf_path = Path(__file__).parent / "documents" / "Pump_Maintenance_Guide.pdf"

print("PDF:", pdf_path)

text = extract_text_from_pdf(pdf_path)

print("PDF characters:", len(text))

chunks = split_text(text)

print("Total chunks:", len(chunks))

for i, chunk in enumerate(chunks):

    print(f"\n========== CHUNK {i + 1} ==========\n")

    print(chunk)