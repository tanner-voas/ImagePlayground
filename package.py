#!/usr/bin/env python3
from pathlib import Path
import json, shutil
root=Path(__file__).resolve().parent
version=json.loads((root/'package.json').read_text())['version']
assert (root/'VERSION').read_text().strip()==version
assert (root/'README.md').read_text().splitlines()[0]==f'# ImagePlayground v{version}'
assert f'<title>ImagePlayground v{version}</title>' in (root/'index.html').read_text()
out=root/'dist/imageplayground'
if out.exists():shutil.rmtree(out)
out.mkdir(parents=True)
shutil.copytree(root/'src',out/'src')
shutil.copy2(root/'style.css',out/'style.css')
(out/'app.js').write_text("import './src/app.js';\n")
