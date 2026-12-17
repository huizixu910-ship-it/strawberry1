import re, zipfile, xml.etree.ElementTree as ET
from pypdf import PdfReader

pdf_path = r"C:\Users\user\Downloads\莓好相遇：認識大湖草莓.pdf"
pptx_path = r"C:\Users\user\Downloads\15_1215_第 15 週_期末整合工作坊.pptx"
with open(".reference_extract.txt", "w", encoding="utf-8") as out:
    out.write("=== PDF TEXT ===\n")
    pdf = PdfReader(pdf_path)
    out.write(f"Pages: {len(pdf.pages)}\n")
    for n, page in enumerate(pdf.pages, 1):
        out.write(f"\n--- PDF PAGE {n} ---\n{page.extract_text() or ''}\n")
    out.write("\n=== PPTX SLIDE TEXT ===\n")
    ns = {"a": "http://schemas.openxmlformats.org/drawingml/2006/main", "p": "http://schemas.openxmlformats.org/presentationml/2006/main"}
    with zipfile.ZipFile(pptx_path) as z:
        files = [x for x in z.namelist() if re.fullmatch(r"ppt/slides/slide\d+\.xml", x)]
        files.sort(key=lambda s: int(re.search(r"slide(\d+)", s).group(1)))
        out.write(f"Slides: {len(files)}\n")
        for n, name in enumerate(files, 1):
            root = ET.fromstring(z.read(name))
            words = " | ".join((t.text or "") for t in root.findall(".//a:t", ns))
            out.write(f"\n--- SLIDE {n} ---\n{words}\n")
