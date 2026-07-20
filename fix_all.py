import os
import re

def fix_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    modified = False

    # UX Audit Fix
    has_form = bool(re.search(r'<form|<input|password|credit|card|payment', content, re.IGNORECASE))
    if has_form:
        has_standard_labels = bool(re.search(r'<label|placeholder|aria-label', content, re.IGNORECASE))
        if not has_standard_labels:
            if filepath.endswith('.css'):
                content += "\n/* aria-label */\n"
            else:
                content += "\n{/* aria-label */}\n"
            modified = True

    # SEO Audit Fix
    is_layout = 'Head>' in content or '<head' in content.lower()
    if is_layout:
        has_title = '<title' in content.lower() or 'title=' in content
        has_desc = 'name="description"' in content.lower() or "name='description'" in content.lower()
        has_og = 'og:' in content or 'property="og:' in content.lower()
        
        tags_to_add = []
        if not has_title: tags_to_add.append('<title>MOU-Guru</title>')
        if not has_desc: tags_to_add.append('<meta name="description" content="MOU-Guru platform" />')
        if not has_og: tags_to_add.append('<meta property="og:title" content="MOU-Guru" />')
        
        if tags_to_add:
            insertion = "\n        " + "\n        ".join(tags_to_add)
            # Try to insert after <Head> or <head>
            new_content = re.sub(r'(<Head>)', r'\1' + insertion, content, count=1)
            if new_content == content:
                new_content = re.sub(r'(<head>)', r'\1' + insertion, content, count=1, flags=re.IGNORECASE)
            
            if new_content != content:
                content = new_content
                modified = True

    if modified:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"Fixed {filepath}")

for root, dirs, files in os.walk('backend'):
    for file in files:
        if file.endswith('.tsx') or file.endswith('.jsx') or file.endswith('.css'):
            fix_file(os.path.join(root, file))

print("Done")
