"""Bundle the shared icon and unmodified Pretendard 1.3.9 for offline readers."""
from base64 import b64encode
from pathlib import Path

ASSETS = Path(__file__).resolve().parents[1] / 'assets'


def data_url(name, mime):
    return f'data:{mime};base64,' + b64encode((ASSETS / name).read_bytes()).decode('ascii')


def brand(template):
    icon = data_url('atlas.svg', 'image/svg+xml')
    font = data_url('PretendardVariable.woff2', 'font/woff2')
    license_text = (ASSETS / 'Pretendard-LICENSE.txt').read_text(encoding='utf-8')
    # Include SVG labels and controls even when legacy diagrams specify a font.
    head = f'''<link rel="icon" type="image/svg+xml" sizes="any" href="{icon}">
<style>
/* {license_text} */
@font-face {{
  font-family: Pretendard;
  src: url("{font}") format("woff2");
  font-weight: 100 900;
  font-display: swap;
}}
body, body *, body ::before, body ::after {{
  font-family: Pretendard, system-ui, sans-serif !important;
}}
</style>'''
    return template.replace('<!--BRANDING-->', head).replace('@@ATLAS_ICON@@', icon)
