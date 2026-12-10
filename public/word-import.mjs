const wordNamespace = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const maxXmlBytes = 8 * 1024 * 1024;
const escapeText = text => String(text ?? '').replace(/[&<>]/g, character => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'})[character]);

async function readDocumentPart(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(bytes.buffer);
  let end = bytes.length - 22;
  while (end >= Math.max(0, bytes.length - 65557) &&
    (view.getUint32(end, true) !== 0x06054b50 || end + 22 + view.getUint16(end + 20, true) !== bytes.length)) end--;
  if (end < Math.max(0, bytes.length - 65557)) throw new Error('This file is not a valid .docx document.');

  const count = view.getUint16(end + 10, true);
  let entry = view.getUint32(end + 16, true);
  for (let index = 0; index < count; index++) {
    if (entry + 46 > end || view.getUint32(entry, true) !== 0x02014b50) break;
    const nameLength = view.getUint16(entry + 28, true);
    const name = new TextDecoder().decode(bytes.subarray(entry + 46, entry + 46 + nameLength));
    if (name === 'word/document.xml') {
      const method = view.getUint16(entry + 10, true);
      const compressedLength = view.getUint32(entry + 20, true);
      const length = view.getUint32(entry + 24, true);
      const local = view.getUint32(entry + 42, true);
      if (length > maxXmlBytes || local + 30 > entry || view.getUint32(local, true) !== 0x04034b50) {
        throw new Error('The Word document is too large or damaged.');
      }
      const offset = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      if (offset + compressedLength > entry) throw new Error('The Word document is damaged.');
      const data = bytes.subarray(offset, offset + compressedLength);
      if (method === 0 && data.length === length) return new TextDecoder().decode(data);
      if (method !== 8) throw new Error('The Word file uses unsupported compression.');
      const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
      const output = new Uint8Array(length);
      let written = 0;
      try {
        while (true) {
          const {done, value} = await reader.read();
          if (done) break;
          if (written + value.length > length) throw new Error('The Word document is damaged.');
          output.set(value, written);
          written += value.length;
        }
      } finally {
        await reader.cancel().catch(() => {});
      }
      if (written !== length) throw new Error('The Word document is damaged.');
      return new TextDecoder().decode(output);
    }
    entry += 46 + nameLength + view.getUint16(entry + 30, true) + view.getUint16(entry + 32, true);
  }
  throw new Error('The file does not contain a Word document.');
}

function wordChild(node, name) {
  return [...(node?.children || [])].find(child => child.namespaceURI === wordNamespace && child.localName === name);
}

function activeProperty(properties, name) {
  const item = wordChild(properties, name);
  return item && !['0', 'false', 'off', 'none'].includes(item.getAttributeNS(wordNamespace, 'val'));
}

function renderWord(node) {
  if (node.namespaceURI !== wordNamespace) return '';
  const type = node.localName;
  if (type === 't') return escapeText(node.textContent);
  if (type === 'br' || type === 'cr') return '<br>';
  if (type === 'tab') return '&#8195;';
  if (['del', 'moveFrom', 'drawing', 'object', 'pict'].includes(type)) return '';
  const content = [...node.children].map(renderWord).join('');
  if (type === 'r') {
    const props = wordChild(node, 'rPr');
    let formatted = content;
    for (const [property, tag] of [['b','strong'],['i','em'],['u','u'],['strike','s'],['highlight','mark']]) {
      if (activeProperty(props, property)) formatted = '<'+tag+'>'+formatted+'</'+tag+'>';
    }
    return formatted;
  }
  if (type === 'p') {
    const props = wordChild(node, 'pPr');
    const style = wordChild(props, 'pStyle')?.getAttributeNS(wordNamespace, 'val') || '';
    const heading = /^Heading([1-6])$/i.exec(style);
    const tag = heading ? 'h'+Math.min(6, Number(heading[1])+1) : style === 'Title' ? 'h2' : 'p';
    const align = wordChild(props, 'jc')?.getAttributeNS(wordNamespace, 'val');
    const alignment = {center:'center',right:'right',both:'justify'}[align];
    return '<'+tag+(alignment?' style="text-align:'+alignment+'"':'')+'>'+(content||'<br>')+'</'+tag+'>';
  }
  const tags = {tbl:'table',tr:'tr',tc:'td'};
  const tag = tags[type];
  return tag ? '<'+tag+'>'+content+'</'+tag+'>' : content;
}

export async function importWordFile(file) {
  if (!/\.docx$/i.test(file.name)) throw new Error('Choose a .docx file. Older .doc files can be saved as .docx in Word.');
  if (file.size > maxXmlBytes) throw new Error('Choose a Word file smaller than 8 MB.');
  const xml = await readDocumentPart(file);
  const document = new DOMParser().parseFromString(xml, 'application/xml');
  if (document.querySelector('parsererror')) throw new Error('The Word text could not be read.');
  const body = document.getElementsByTagNameNS(wordNamespace, 'body')[0];
  if (!body?.textContent.trim()) throw new Error('The document does not contain readable text.');
  return renderWord(body);
}
