"""Inspect a publication candidate from stdin without rewriting its bytes."""
import io
import json
import re
import sys
from pypdf import PdfReader


def inspect(data):
    doc = PdfReader(io.BytesIO(data))
    if doc.is_encrypted:
        raise ValueError('암호화된 파일입니다.')
    # Fast web view (linearized PDF) includes its own small, first xref.
    linear = b'/Linearized' in data[:1024] and 0 < data.find(b'%%EOF') < 8192
    if doc.trailer.get('/Prev') or len(re.findall(rb'startxref\s+\d+\s+%%EOF', data)) > 1 + linear:
        raise ValueError('편집 이력이 남았습니다. 별도의 최종본으로 다시 내보내세요.')
    root = doc.root_object
    names = root.get('/Names', {})
    form = root.get('/AcroForm', {})
    if (any(key in root for key in ['/OpenAction', '/AA', '/AF', '/Collection'])
            or any(key in names for key in ['/EmbeddedFiles', '/JavaScript'])
            or form.get('/Fields') or '/XFA' in form or not len(doc.pages)):
        raise ValueError('실행 동작, 첨부물, 양식 또는 쪽수를 확인하세요.')
    for page in doc.pages:
        if '/AA' in page or '/AF' in page:
            raise ValueError('페이지 동작이나 첨부물이 있습니다.')
        for entry in page.get('/Annots', []):
            note = entry.get_object()
            action = note.get('/A', {})
            if (note.get('/Subtype') != '/Link' or '/AA' in note or '/Next' in action
                    or action.get('/S') not in (None, '/GoTo', '/URI')
                    or ('/URI' in action and not str(action['/URI']).startswith(('https://', 'http://', 'mailto:')))):
                raise ValueError('주석, 메모 또는 특수 링크를 제거한 후 등록하세요.')
    metadata = doc.metadata or {}
    return {'pages': len(doc.pages), 'author': str(metadata.get('/Author', '')),
            'title': str(metadata.get('/Title', ''))}


try:
    print(json.dumps(inspect(sys.stdin.buffer.read())))
except ValueError as exc:
    sys.exit(str(exc))
except Exception:
    sys.exit('PDF 내부 구조를 확인할 수 없습니다. 발행용 형식으로 다시 내보내세요.')
