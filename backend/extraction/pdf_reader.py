"""Local text/table reading for MMU plans, with Tesseract for image-only pages."""
import os
import re
import shutil
from contextlib import contextmanager
from io import BytesIO
from pathlib import Path

import pdfplumber
import pytesseract
from PIL import Image
from fastapi import HTTPException
from pdfminer.pdfexceptions import PDFException


@contextmanager
def open_pdf(data):
    try:
        with pdfplumber.open(BytesIO(data)) as document:
            yield document
    except (PDFException, pdfplumber.utils.exceptions.PdfminerException) as exc:
        raise HTTPException(422, "Cannot read PDF. Upload an unlocked PDF file.") from exc


def scan_image(page):
    return page.to_image(resolution=220).original.convert("L")


def ocr(image, config=""):
    executable = os.getenv("TESSERACT_CMD") or shutil.which("tesseract")
    if not executable and os.name == "nt":
        path = Path(os.environ.get("ProgramFiles", "")) / "Tesseract-OCR/tesseract.exe"
        if path.is_file():
            executable = str(path)
    if not executable:
        raise HTTPException(503, "Scanned PDF requires Tesseract OCR on the server.")
    pytesseract.pytesseract.tesseract_cmd = executable
    return pytesseract.image_to_string(image, lang="eng", config=config)


def page_text(page):
    return page.extract_text() or ocr(scan_image(page))


def _rules(image, fraction):
    """Find dark ruled lines across a grayscale image, merging adjacent pixels."""
    result = []
    previous = -2
    for y in range(image.height):
        dark = image.crop((0, y, image.width, y + 1)).histogram()
        if sum(dark[:150]) > image.width * fraction:
            if y > previous + 1:
                result.append(y)
            previous = y
    return result


def scanned_week_table(image):
    """Recover week and assessment cells from a ruled, scanned MMU weekly table."""
    horizontal = _rules(image, 0.55)
    if len(horizontal) < 3:
        raise HTTPException(422, "Cannot identify the weekly table in this scan.")
    grid = image.crop((0, horizontal[0], image.width, horizontal[-1]))
    vertical = _rules(grid.transpose(Image.Transpose.TRANSPOSE), 0.45)

    def cell(left, right, top, bottom):
        area = image.crop((left + 6, top + 5, right - 4, bottom - 4))
        ink = area.point(lambda p: 255 if p < 140 else 0)
        bounds = ink.getbbox()
        if not bounds or bounds[3] - bounds[1] < 7:
            return ""
        padded = image.crop((left + 3, top + 3, right - 2, bottom - 2))
        return ocr(padded, "--psm 6").strip()

    columns = list(zip(vertical, vertical[1:]))
    for index, (top, bottom) in enumerate(zip(horizontal, horizontal[1:])):
        if bottom - top < 12:
            continue
        header = [cell(x, end, top, bottom) for x, end in columns]
        assessment = next((i for i, label in enumerate(header) if "ASSESSMENT" in label.upper()), None)
        if assessment is None:
            continue
        rows = [["WEEK", "ASSESSMENT METHOD"]]
        for y, end_y in zip(horizontal[index + 1:], horizontal[index + 2:]):
            if end_y - y < 12:
                continue
            week = cell(*columns[0], y, end_y).rstrip(".,")
            if re.search(r"\d", week):
                description = cell(*columns[assessment], y, end_y)
                # Tesseract often reads the narrow strokes in "Part II" as l or |.
                description = re.sub(r"(\bPart\s+)([Il|]{1,3})(?=\s*\()",
                                     lambda m: m[1] + "I" * len(m[2]), description)
                rows.append([week, description])
        return rows
    raise HTTPException(422, "Could not locate the assessment column in this scan.")
