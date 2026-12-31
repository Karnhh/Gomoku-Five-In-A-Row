"""What the pages of a language show, for the fonts that have one glyph for each word or syllable of them."""
import json
import re
from pathlib import Path

I18N = Path(__file__).parent


def shown(lang, pattern):
    """All that the pattern finds in the texts of a language and in the names of the menu, each once and in order."""
    files = (I18N.parent / 'locales' / lang).glob('*.json')
    texts = [text for file in files for text in json.loads(file.read_text('utf8')).values()]
    texts.append((I18N / 'catalog.ts').read_text('utf8'))
    return sorted({found[0] for text in texts for found in re.finditer(pattern, text)})
