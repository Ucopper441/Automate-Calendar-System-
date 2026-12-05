"""Excel export of all supplied review rows, including week-only assessments."""
from io import BytesIO

from openpyxl import Workbook
from openpyxl.styles import Font

from shared.schema import Assessment


def make_xlsx(assessments: list[Assessment]) -> bytes:
    book = Workbook()
    sheet = book.active
    sheet.title = "Assessments"
    sheet.append(["Subject", "Title", "Type", "Event", "Week start", "Week end",
                  "Exact date", "Weight (%)", "Confirmed"])
    for index, row in enumerate(assessments, start=2):
        sheet.append([row.subject_code, row.title, row.type, row.event, row.week_start,
                      row.week_end, row.date, row.weightage, row.confirmed])
        for column in range(1, 5):
            sheet.cell(index, column).data_type = "s"
        sheet.cell(index, 7).number_format = "yyyy-mm-dd"
    sheet.freeze_panes = "A2"
    sheet.auto_filter.ref = sheet.dimensions
    for header, width in zip(sheet[1], [16, 55, 16, 12, 13, 13, 16, 13, 13]):
        header.font = Font(bold=True)
        sheet.column_dimensions[header.column_letter].width = width
    output = BytesIO()
    book.save(output)
    return output.getvalue()
