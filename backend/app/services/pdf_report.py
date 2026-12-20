import io
from datetime import datetime, timezone
from typing import Any, Dict

from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas


def generate_investigation_pdf(investigation_id: str, state: Dict[str, Any]) -> bytes:
    buffer = io.BytesIO()
    c = canvas.Canvas(buffer, pagesize=letter)
    width, height = letter
    y = height - 50

    def draw_line(text: str, font="Helvetica", size=10, offset=14):
        nonlocal y
        if y < 60:
            c.showPage()
            y = height - 50
        c.setFont(font, size)
        c.drawString(50, y, text[:105])
        y -= offset

    draw_line("SENTRIX AI — INTELLIGENCE REPORT", font="Helvetica-Bold", size=15, offset=22)
    draw_line(f"Investigation ID: {investigation_id}", font="Helvetica-Bold", size=11, offset=16)
    draw_line(
        f"Generated: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}",
        size=9,
        offset=20,
    )

    report = state.get("report", {})
    draw_line("1. Executive Summary", font="Helvetica-Bold", size=12, offset=16)
    draw_line(str(report.get("1_executive_summary", "N/A")), size=10, offset=18)

    draw_line("2. Extracted Indicators", font="Helvetica-Bold", size=12, offset=16)
    indicators = state.get("identified_indicators", [])
    if not indicators:
        draw_line("None extracted.", size=10, offset=14)
    else:
        for ind in indicators[:15]:
            draw_line(f"- [{ind.get('type')}] {ind.get('value')}", size=9, offset=13)

    draw_line("3. Confidence & Limitations", font="Helvetica-Bold", size=12, offset=18)
    for lim in report.get("9_confidence_and_limitations", []):
        draw_line(f"- {lim}", size=9, offset=13)

    c.save()
    buffer.seek(0)
    return buffer.read()
