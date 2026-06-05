// Generates a tiny but spec-valid EPUB for smoke-testing the importer.
import { zipSync, strToU8 } from 'fflate';
import { writeFileSync } from 'node:fs';

// A 2x3 red PNG as the cover.
const coverPng = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAYAAAB2zRYAAAAAFklEQVR4nGP8z8Dwn4EIwMRAJBhVSF8FAFKhARrZeKZfAAAAAElFTkSuQmCC',
	'base64'
);

const chapter = (n, title, body) =>
	`<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html><html xmlns="http://www.w3.org/1999/xhtml"><head><title>${title}</title></head>
<body><h1>${title}</h1>${body}</body></html>`;

const files = {
	mimetype: strToU8('application/epub+zip'),
	'META-INF/container.xml': strToU8(`<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`),
	'OEBPS/content.opf': strToU8(`<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="bookid">urn:uuid:sample-0001</dc:identifier>
    <dc:title>The Sample Voyage</dc:title>
    <dc:creator>Ada Lovelace</dc:creator>
    <dc:language>en</dc:language>
    <dc:publisher>Career-Ops Press</dc:publisher>
    <dc:description>A tiny book used to verify the reader works end to end.</dc:description>
    <meta name="cover" content="cover-img"/>
  </metadata>
  <manifest>
    <item id="cover-img" href="cover.png" media-type="image/png" properties="cover-image"/>
    <item id="c1" href="ch1.xhtml" media-type="application/xhtml+xml"/>
    <item id="c2" href="ch2.xhtml" media-type="application/xhtml+xml"/>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
  </manifest>
  <spine>
    <itemref idref="c1"/>
    <itemref idref="c2"/>
  </spine>
</package>`),
	'OEBPS/nav.xhtml': strToU8(`<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>Contents</title></head>
<body><nav epub:type="toc"><ol>
  <li><a href="ch1.xhtml">Chapter One</a></li>
  <li><a href="ch2.xhtml">Chapter Two</a></li>
</ol></nav></body></html>`),
	'OEBPS/ch1.xhtml': strToU8(
		chapter(1, 'Chapter One', '<p>' + 'It was a calm morning at sea. '.repeat(60) + '</p>')
	),
	'OEBPS/ch2.xhtml': strToU8(
		chapter(2, 'Chapter Two', '<p>' + 'The voyage continued past the horizon. '.repeat(60) + '</p>')
	),
	'OEBPS/cover.png': new Uint8Array(coverPng)
};

// The `mimetype` entry must be stored first and uncompressed per the spec.
const zipped = zipSync(files, { level: 0 });
writeFileSync(process.argv[2] ?? 'sample.epub', zipped);
console.log('wrote', process.argv[2] ?? 'sample.epub', zipped.length, 'bytes');
