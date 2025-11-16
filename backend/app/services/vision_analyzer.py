import os
import io
import logging
import mimetypes
from google.cloud import vision
from google.oauth2 import service_account
from PyPDF2 import PdfReader
import docx
import pptx
import openpyxl

logger = logging.getLogger(__name__)

# Load service account credentials for Google Vision API
SERVICE_ACCOUNT_PATH = os.getenv("GOOGLE_APPLICATION_CREDENTIALS")

if not SERVICE_ACCOUNT_PATH or not os.path.exists(SERVICE_ACCOUNT_PATH):
    raise RuntimeError("Google service account file not found or invalid path.")

credentials = service_account.Credentials.from_service_account_file(SERVICE_ACCOUNT_PATH)
vision_client = vision.ImageAnnotatorClient(credentials=credentials)


def _extract_from_pdf(file_content: bytes) -> str:
    try:
        pdf = PdfReader(io.BytesIO(file_content))
        text = ""
        for page in pdf.pages:
            text += page.extract_text() or ""
        return text.strip() or "No readable text found in PDF."
    except Exception as e:
        logger.error(f"PDF extraction failed: {e}")
        return "Failed to read PDF content."


def _extract_from_docx(file_content: bytes) -> str:
    try:
        document = docx.Document(io.BytesIO(file_content))
        return "\n".join([para.text for para in document.paragraphs if para.text.strip()]) or "No text found in document."
    except Exception as e:
        logger.error(f"DOCX extraction failed: {e}")
        return "Failed to read DOCX content."


def _extract_from_pptx(file_content: bytes) -> str:
    try:
        prs = pptx.Presentation(io.BytesIO(file_content))
        text_runs = []
        for slide in prs.slides:
            for shape in slide.shapes:
                if hasattr(shape, "text"):
                    text_runs.append(shape.text)
        return "\n".join(text_runs) or "No text found in presentation."
    except Exception as e:
        logger.error(f"PPTX extraction failed: {e}")
        return "Failed to read PPTX content."


def _extract_from_xlsx(file_content: bytes) -> str:
    try:
        wb = openpyxl.load_workbook(io.BytesIO(file_content), data_only=True)
        result = []
        for sheet in wb.worksheets:
            result.append(f"--- Sheet: {sheet.title} ---")
            for row in sheet.iter_rows(values_only=True):
                line = " | ".join([str(cell) if cell is not None else "" for cell in row])
                result.append(line)
        return "\n".join(result) or "No text found in spreadsheet."
    except Exception as e:
        logger.error(f"XLSX extraction failed: {e}")
        return "Failed to read XLSX content."


def _extract_from_image(file_content: bytes) -> str:
    """Use Google Vision API for OCR or label detection"""
    try:
        image = vision.Image(content=file_content)
        response = vision_client.document_text_detection(image=image)

        if response.error.message:
            logger.error(f"Google Vision API error: {response.error.message}")
            raise Exception(f"Vision API Error: {response.error.message}")

        if response.full_text_annotation and response.full_text_annotation.text.strip():
            return response.full_text_annotation.text.strip()

        # fallback to label detection
        response_labels = vision_client.label_detection(image=image)
        if response_labels.label_annotations:
            labels = [label.description for label in response_labels.label_annotations]
            return "Detected labels: " + ", ".join(labels)

        return "No text or labels found in image."

    except Exception as e:
        logger.error(f"Unexpected error in Vision OCR: {e}", exc_info=True)
        raise e


def analyze_file(file_content: bytes, filename: str) -> str:
    """
    Analyzes image or document and extracts readable text using the right parser.
    Supports: images, PDF, DOCX, PPTX, XLSX.
    """
    try:
        mime_type, _ = mimetypes.guess_type(filename)
        if not mime_type:
            mime_type = "application/octet-stream"

        mime_type = mime_type.lower()

        if mime_type.startswith("image/"):
            return _extract_from_image(file_content)
        elif mime_type == "application/pdf":
            return _extract_from_pdf(file_content)
        elif mime_type in ["application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/msword"]:
            return _extract_from_docx(file_content)
        elif mime_type in ["application/vnd.openxmlformats-officedocument.presentationml.presentation", "application/vnd.ms-powerpoint"]:
            return _extract_from_pptx(file_content)
        elif mime_type in ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/vnd.ms-excel"]:
            return _extract_from_xlsx(file_content)
        else:
            # fallback: attempt OCR as image if unknown binary
            return _extract_from_image(file_content)

    except Exception as e:
        logger.error(f"Unexpected error analyzing file {filename}: {e}", exc_info=True)
        return f"Could not process file: {e}"
