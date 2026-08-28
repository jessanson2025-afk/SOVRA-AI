from pathlib import Path

from rag import extract_text_from_pdf, split_text


pdf_path = Path(__file__).resolve().parents[1] / "documents" / "Pump_Maintenance_Guide.pdf"

print("Document:", pdf_path)

text = extract_text_from_pdf(pdf_path)

print("Document characters:", len(text))

chunks = split_text(text)

print("Total chunks:", len(chunks))

for index, chunk in enumerate(chunks, start=1):
    print(f"\n========== CHUNK {index} ==========\n")
    print(chunk)