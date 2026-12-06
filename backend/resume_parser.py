import pymupdf
from docx import Document
from io import BytesIO


def extract_pdf(file_bytes):
    with pymupdf.open(
        stream=file_bytes,
        filetype="pdf"
    ) as document:
        return "\n".join(
            page.get_text() for page in document
        ).strip()


def extract_docx(file_bytes):
    document = Document(BytesIO(file_bytes))
    text = []

    for paragraph in document.paragraphs:
        text.append(paragraph.text)

    for table in document.tables:
        for row in table.rows:
            for cell in row.cells:
                text.append(cell.text)

    return "\n".join(text).strip()


def extract_resume(filename, file_bytes):
    filename = filename.lower()

    if filename.endswith(".pdf"):
        return extract_pdf(file_bytes)

    elif filename.endswith(".docx"):
        return extract_docx(file_bytes)

    else:
        raise ValueError("Unsupported file format")
