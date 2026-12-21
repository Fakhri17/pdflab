export const SITE_URL = 'https://pdflabs.my.id'
export const SITE_NAME = 'pdflab'
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`

export const TOOL_ORDER = [
  'split',
  'merge',
  'organize',
  'compress',
  'crop',
  'resize',
  'nup',
  'watermark',
  'page-numbers',
  'sign',
  'redact',
  'forms',
  'unlock',
  'compare',
  'images-to-pdf',
  'pdf-to-image',
  'extract-text',
  'metadata',
]

export const HOME_FAQS = [
  {
    q: 'Are my PDF files uploaded to a server?',
    a: 'No. Every tool in pdflab runs entirely inside your browser using JavaScript and WebAssembly. Your files never leave your device.',
  },
  {
    q: 'Does pdflab work offline?',
    a: 'Yes. pdflab is an installable Progressive Web App (PWA). Once loaded, all 18 PDF tools work completely offline without an internet connection.',
  },
  {
    q: 'Is pdflab free to use without registration?',
    a: 'Yes. All 18 PDF tools are completely free with no account, no watermark added to your exports, and no daily file count limits.',
  },
]

export const SEO_ROUTES = {
  home: {
    key: 'home',
    path: '/',
    name: 'pdflab',
    title: 'pdflab — Free Private PDF Tools in Your Browser',
    description:
      'Split, merge, compress, sign, crop, resize, watermark, fill forms, and convert PDFs right in your browser. 100% client-side — your files never leave your device.',
    priority: '1.0',
    changefreq: 'weekly',
  },
  split: {
    key: 'split',
    path: '/split',
    name: 'Split PDF',
    navLabel: 'Split',
    cardDescription: 'Cut a PDF into separate files by page or interval.',
    title: 'Split PDF Online Free — Private, No Upload | pdflab',
    description:
      'Split a PDF into separate files right in your browser. Click between page previews or split every N pages — 100% local and private with zero uploads.',
    heading: 'Split PDF',
    intro: 'Pick split points from the page previews, then download the results.',
    steps: [
      'Drop one or more PDF files into the upload area or click to select from your device.',
      'Click the scissors between pages to mark split points, or enable "Split every N pages".',
      'Click Split to download your separate PDF files (automatically zipped when multiple outputs are created).',
    ],
    faqs: [
      {
        q: 'Can I split a PDF every fixed number of pages?',
        a: 'Yes. Turn on "Split every" in the toolbar and choose how many pages you want in each output PDF.',
      },
      {
        q: 'Can I reorder or rotate pages before splitting?',
        a: 'Yes. Drag page thumbnails to reorder them, rotate or duplicate individual pages, and preview pages full-screen before exporting.',
      },
      {
        q: 'Does splitting upload my document anywhere?',
        a: 'No. All page rendering and PDF splitting happens locally in your browser memory.',
      },
    ],
    related: ['merge', 'organize', 'compress'],
    priority: '0.9',
    changefreq: 'monthly',
  },
  merge: {
    key: 'merge',
    path: '/merge',
    name: 'Merge PDF',
    navLabel: 'Merge',
    cardDescription: 'Combine multiple PDFs into a single document.',
    title: 'Merge PDF Files Online Free — Private, No Upload | pdflab',
    description:
      'Combine multiple PDF documents into one file directly in your browser. Reorder files with drag-and-drop, rotate pages, and download instantly without uploading.',
    heading: 'Merge PDF',
    intro: 'Arrange your files, then merge them into one.',
    steps: [
      'Add two or more PDF files by dragging them onto the page or selecting them from your device.',
      'Drag the cards to set the final order, rotate files if needed, and customize the output filename.',
      'Click Merge PDF to generate and download your combined document immediately.',
    ],
    faqs: [
      {
        q: 'How many PDF files can I merge at once?',
        a: 'You can add as many PDFs as your browser memory allows, with each individual file up to 20 MB.',
      },
      {
        q: 'Will merging reduce the quality of text or images?',
        a: 'No. pdflab copies original PDF pages directly without rasterizing, so text stays sharp and selectable.',
      },
      {
        q: 'Can I rotate one PDF before combining it with others?',
        a: 'Yes. Click the rotate icon on any file card to rotate all pages in that PDF by 90 degrees before merging.',
      },
    ],
    related: ['split', 'organize', 'page-numbers'],
    priority: '0.9',
    changefreq: 'monthly',
  },
  organize: {
    key: 'organize',
    path: '/organize',
    name: 'Organize PDF',
    navLabel: 'Organize',
    cardDescription: 'Reorder, rotate, or delete individual PDF pages.',
    title: 'Organize PDF Pages — Reorder, Rotate & Delete Free | pdflab',
    description:
      'Rearrange, rotate, or delete pages inside any PDF directly in your browser. Visual thumbnails, instant local export, and complete privacy.',
    heading: 'Organize PDF',
    intro: 'Rotate, delete, or rearrange pages however you like.',
    steps: [
      'Upload a PDF file to view visual thumbnails of every page.',
      'Drag pages into a new order, rotate individual or all pages, and mark unwanted pages for deletion.',
      'Click Save PDF to download the reorganized document.',
    ],
    faqs: [
      {
        q: 'Can I undo a deleted page before saving?',
        a: 'Yes. Deleted pages are only marked until export — click Restore on any deleted page or hit Reset to restore everything.',
      },
      {
        q: 'Can I preview a page at full size before deleting it?',
        a: 'Yes. Click the magnifying glass icon on any page thumbnail to inspect it in a full-screen preview modal.',
      },
      {
        q: 'Does organizing affect the original PDF on my computer?',
        a: 'No. Your original file is never modified; pdflab creates a brand-new PDF download.',
      },
    ],
    related: ['split', 'merge', 'crop'],
    priority: '0.8',
    changefreq: 'monthly',
  },
  compress: {
    key: 'compress',
    path: '/compress',
    name: 'Compress PDF',
    navLabel: 'Compress',
    cardDescription: 'Shrink PDF file size while keeping text crisp.',
    title: 'Compress PDF Online Free — Reduce Size Privately | pdflab',
    description:
      'Reduce PDF file size directly in your browser with smart image optimization that keeps text selectable. Supports batch compression and ZIP downloads.',
    heading: 'Compress PDF',
    intro: 'Shrink your PDF so it is easier to send.',
    steps: [
      'Drop one or multiple PDF files into the compression workspace.',
      'Choose a compression level (Low, Medium, or High) depending on whether you prioritize quality or smallest size.',
      'Click Compress PDF, review the before-and-after size savings, and download individual files or a ZIP archive.',
    ],
    faqs: [
      {
        q: 'Will my PDF text stay selectable after compression?',
        a: 'Yes. On standard optimization levels, pdflab recompresses embedded images and PDF streams while preserving selectable vector text.',
      },
      {
        q: 'What if my PDF is already as small as possible?',
        a: 'pdflab compares the result with your original file and automatically keeps the original if compression does not reduce the size.',
      },
      {
        q: 'Can I compress multiple PDFs at the same time?',
        a: 'Yes. Add multiple files to batch-compress them and download all results together in one ZIP file.',
      },
    ],
    related: ['resize', 'pdf-to-image', 'merge'],
    priority: '0.9',
    changefreq: 'monthly',
  },
  crop: {
    key: 'crop',
    path: '/crop',
    name: 'Crop PDF',
    navLabel: 'Crop',
    cardDescription: 'Trim extra margins from all or selected pages.',
    title: 'Crop PDF Margins Online Free — Private Browser Tool | pdflab',
    description:
      'Trim unwanted margins and white borders from PDF pages in millimeters with a live visual overlay. Apply to all pages or custom page ranges locally.',
    heading: 'Crop PDF',
    intro: 'Trim off page edges you do not need.',
    steps: [
      'Upload your PDF to load the page preview and margin overlay.',
      'Set top, bottom, left, and right crop margins in millimeters or pick a quick preset.',
      'Optionally specify a page range, then click Download PDF.',
    ],
    faqs: [
      {
        q: 'Can I crop only specific pages instead of the whole PDF?',
        a: 'Yes. Enter a page range such as "1-3, 5" in the Pages field, or leave it blank to crop every page.',
      },
      {
        q: 'Does cropping change the resolution of my PDF?',
        a: 'No. Cropping updates the PDF CropBox cleanly without re-encoding text or images.',
      },
      {
        q: 'Does it work on rotated PDF pages?',
        a: 'Yes. pdflab accounts for page rotation so top, bottom, left, and right margins match what you see on screen.',
      },
    ],
    related: ['resize', 'organize', 'compress'],
    priority: '0.8',
    changefreq: 'monthly',
  },
  resize: {
    key: 'resize',
    path: '/resize',
    name: 'Resize PDF',
    navLabel: 'Resize',
    cardDescription: 'Convert pages to A4, A5, Letter, or Legal size.',
    title: 'Resize PDF Pages to A4, A5, Letter or Legal Free | pdflab',
    description:
      'Standardize PDF page dimensions to A4, A5, Letter, or Legal with custom margins and auto orientation. Runs 100% locally in your browser.',
    heading: 'Resize PDF',
    intro: 'Make every page A4, Letter, or another paper size.',
    steps: [
      'Select or drop your PDF document to preview how it fits the new sheet.',
      'Choose a target paper size (A4, A5, Letter, Legal), orientation mode, and margin in millimeters.',
      'Click Download PDF to scale every page cleanly onto the chosen paper size.',
    ],
    faqs: [
      {
        q: 'Will resizing distort or stretch my PDF content?',
        a: 'No. Content is scaled proportionally and centered inside the new paper size with your chosen margin.',
      },
      {
        q: 'What does Auto orientation do?',
        a: 'Auto matches each original page — portrait pages stay portrait and landscape pages stay landscape on the new paper size.',
      },
      {
        q: 'Are files sent to an external server during resizing?',
        a: 'Never. All scaling and PDF generation runs privately inside your browser.',
      },
    ],
    related: ['crop', 'compress', 'images-to-pdf'],
    priority: '0.8',
    changefreq: 'monthly',
  },
  watermark: {
    key: 'watermark',
    path: '/watermark',
    name: 'Watermark',
    navLabel: 'Watermark',
    cardDescription: 'Stamp text or logo watermarks with live preview.',
    title: 'Add Watermark to PDF Online Free — Text or Logo | pdflab',
    description:
      'Add custom text or image watermarks to PDF pages with live preview, opacity, rotation, tiled mode, and page range control — 100% private in your browser.',
    heading: 'Watermark',
    intro: 'Put text or a logo on your PDF pages.',
    steps: [
      'Upload a PDF file to see a live preview of the first page.',
      'Choose Text or Image watermark, customize font, color, size, opacity, rotation, position, or tiling.',
      'Set target pages if needed and click Download PDF.',
    ],
    faqs: [
      {
        q: 'Can I repeat a watermark across the entire page?',
        a: 'Yes. Enable "Repeat watermark (tile)" and adjust the tile spacing and rotation for a diagonal grid pattern.',
      },
      {
        q: 'What image formats work for logo watermarks?',
        a: 'Both PNG (including transparent backgrounds) and JPG images are supported.',
      },
      {
        q: 'Can I apply a watermark only to selected pages?',
        a: 'Yes. Enter page ranges like "2-5, 8" in the Pages field, or leave it blank to watermark all pages.',
      },
    ],
    related: ['page-numbers', 'sign', 'metadata'],
    priority: '0.8',
    changefreq: 'monthly',
  },
  'page-numbers': {
    key: 'page-numbers',
    path: '/page-numbers',
    name: 'Page Numbers',
    navLabel: 'Numbers',
    cardDescription: 'Insert customizable page numbers onto any PDF.',
    title: 'Add Page Numbers to PDF Online Free — Private Tool | pdflab',
    description:
      'Add clean page numbers to PDF documents directly in your browser. Choose position, numbering format, starting number, font size, and page range.',
    heading: 'Page Numbers',
    intro: 'Add numbers to every page of your PDF.',
    steps: [
      'Upload your PDF to open the live page preview.',
      'Pick a position (top or bottom, left, center, or right), numbering style, starting number, and font size.',
      'Optionally skip cover pages using the Pages range field, then download your numbered PDF.',
    ],
    faqs: [
      {
        q: 'How do I skip the cover page when numbering?',
        a: 'Enter "2-N" (for example "2-15") in the Pages field and keep "Start at" set to 1 so page 2 begins at number 1.',
      },
      {
        q: 'Which numbering formats are supported?',
        a: 'You can choose plain numbers (1), "Page 1", "1 / 10", or "Page 1 of 10".',
      },
      {
        q: 'Does numbering work on landscape or rotated pages?',
        a: 'Yes. Page numbers are positioned relative to the visible page orientation.',
      },
    ],
    related: ['watermark', 'merge', 'organize'],
    priority: '0.8',
    changefreq: 'monthly',
  },
  sign: {
    key: 'sign',
    path: '/sign',
    name: 'Sign PDF',
    navLabel: 'Sign',
    cardDescription: 'Draw or upload a signature and place it on any page.',
    title: 'Sign PDF Online Free — Private, No Account Needed | pdflab',
    description:
      'Draw or upload your signature and place it directly onto PDF pages in your browser. Resize, position across multiple pages, and download with zero uploads.',
    heading: 'Sign PDF',
    intro: 'Sign right on your PDF pages, then download.',
    steps: [
      'Open your PDF file to display pages interactively.',
      'Draw your signature directly on the page (in black or blue ink) or upload a PNG/JPG signature image.',
      'Drag to position, resize using the corner handle or slider, add signatures to more pages if needed, and click Download PDF.',
    ],
    faqs: [
      {
        q: 'Is it safe to sign confidential contracts on pdflab?',
        a: 'Yes. Neither your PDF nor your signature image is ever uploaded to any server — signing happens 100% locally on your device.',
      },
      {
        q: 'Can I reuse the same signature on multiple pages?',
        a: 'Yes. Navigate to another page and click "Place again" in the sidebar to stamp the same signature without redrawing.',
      },
      {
        q: 'Can I upload a transparent PNG signature?',
        a: 'Yes. Click Upload in the toolbar to place a transparent PNG or JPG signature image onto any page.',
      },
    ],
    related: ['forms', 'watermark', 'compress'],
    priority: '0.9',
    changefreq: 'monthly',
  },
  forms: {
    key: 'forms',
    path: '/forms',
    name: 'Fill Form',
    navLabel: 'Forms',
    cardDescription: 'Fill out interactive PDF form fields and lock them.',
    title: 'Fill PDF Form Online Free — Local & Private | pdflab',
    description:
      'Fill out interactive PDF forms directly in your browser without printing. Supports text fields, checkboxes, radio buttons, dropdowns, and optional flattening.',
    heading: 'Fill Form',
    intro: 'Fill out PDF forms without printing them first.',
    steps: [
      'Upload a fillable PDF form to automatically detect all interactive fields.',
      'Complete text inputs, checkboxes, radio buttons, and dropdown menus.',
      'Optionally check "Lock fields" to flatten the form so values cannot be edited later, then click Download PDF.',
    ],
    faqs: [
      {
        q: 'What does "Lock fields" do?',
        a: 'Locking flattens interactive form fields directly onto the page content so recipients cannot accidentally alter your answers.',
      },
      {
        q: 'Are my personal details stored anywhere?',
        a: 'No. Everything stays inside your browser tab and is cleared as soon as you leave or reset the page.',
      },
      {
        q: 'Why does a PDF say it has no fillable fields?',
        a: 'Some PDFs are flat scans or printed documents without AcroForm fields. For those, you can use Sign PDF to place signatures or images.',
      },
    ],
    related: ['sign', 'metadata', 'compress'],
    priority: '0.8',
    changefreq: 'monthly',
  },
  'images-to-pdf': {
    key: 'images-to-pdf',
    path: '/images-to-pdf',
    name: 'Images to PDF',
    navLabel: 'Images',
    cardDescription: 'Turn JPG and PNG photos into a single PDF.',
    title: 'Images to PDF Converter Free — JPG & PNG to PDF | pdflab',
    description:
      'Convert JPG and PNG images into a single PDF document right in your browser. Drag to reorder, rotate images, choose A4 or fit-to-image, with zero uploads.',
    heading: 'Images to PDF',
    intro: 'Turn JPG or PNG photos into a single PDF.',
    steps: [
      'Drop one or more JPG or PNG images into the upload area.',
      'Drag cards to set page order, rotate photos if needed, and select Fit to image or A4 layout.',
      'Set your output filename and click Create PDF to download.',
    ],
    faqs: [
      {
        q: 'Should I pick "Fit to image" or "A4"?',
        a: 'Choose "Fit to image" for exact photo dimensions with no borders, or "A4" if you plan to print or standardize mixed image sizes.',
      },
      {
        q: 'Can I mix portrait and landscape photos in one PDF?',
        a: 'Yes. Select "Auto per image" orientation under A4 so each page automatically rotates to match its photo.',
      },
      {
        q: 'Are my photos uploaded to the cloud?',
        a: 'No. Your images are embedded into a PDF locally on your device.',
      },
    ],
    related: ['pdf-to-image', 'merge', 'compress'],
    priority: '0.9',
    changefreq: 'monthly',
  },
  'pdf-to-image': {
    key: 'pdf-to-image',
    path: '/pdf-to-image',
    name: 'PDF to Image',
    navLabel: 'To Image',
    cardDescription: 'Export PDF pages as high-resolution JPG or PNG.',
    title: 'PDF to Image Converter Free — Export JPG or PNG | pdflab',
    description:
      'Convert PDF pages to crisp JPG or PNG images at 72, 150, or 300 DPI directly in your browser. Export specific pages or download all images as a ZIP.',
    heading: 'PDF to Image',
    intro: 'Save each PDF page as a JPG or PNG image.',
    steps: [
      'Upload a PDF file to preview the document.',
      'Choose JPG or PNG format, select resolution (72, 150, or 300 DPI), and optionally enter a page range.',
      'Click Download to save a single image or a ZIP archive containing all converted pages.',
    ],
    faqs: [
      {
        q: 'Which DPI quality should I choose?',
        a: 'Use 72 DPI for quick web previews, 150 DPI for balanced readability and file size, or 300 DPI for sharp printing and high-detail slides.',
      },
      {
        q: 'When should I choose PNG instead of JPG?',
        a: 'Choose PNG for crisp text, charts, and diagrams without compression artifacts; choose JPG for smaller file sizes on photo-heavy pages.',
      },
      {
        q: 'Can I convert just a few pages instead of the entire PDF?',
        a: 'Yes. Enter page numbers like "1, 3-5" in the Pages box to export only the pages you need.',
      },
    ],
    related: ['images-to-pdf', 'extract-text', 'compress'],
    priority: '0.9',
    changefreq: 'monthly',
  },
  'extract-text': {
    key: 'extract-text',
    path: '/extract-text',
    name: 'Extract Text',
    navLabel: 'Text',
    cardDescription: 'Pull plain text out of a PDF to copy or save as .txt.',
    title: 'Extract Text from PDF Online Free — Copy or Save TXT | pdflab',
    description:
      'Extract all selectable text from a PDF directly in your browser. Copy with one click or download as a clean .txt file with optional page separators.',
    heading: 'Extract Text',
    intro: 'Pull all the text out of a PDF, then copy it or save it as a .txt file.',
    steps: [
      'Drop or choose a PDF document to extract text automatically.',
      'Toggle page separators on or off and review the word and page count.',
      'Click Copy to paste the text anywhere, or Download .txt to save it to your device.',
    ],
    faqs: [
      {
        q: 'Why does a PDF show no extractable text?',
        a: 'PDFs created from paper scans or photos contain images rather than embedded text characters, so plain text extraction cannot read them.',
      },
      {
        q: 'Can I keep track of where each page begins in the output?',
        a: 'Yes. Leave "Page separators" checked to insert clear page headers between each page of extracted text.',
      },
      {
        q: 'Is my document text read by any server or AI?',
        a: 'No. Text extraction runs 100% locally in your browser using pdf.js.',
      },
    ],
    related: ['pdf-to-image', 'metadata', 'split'],
    priority: '0.8',
    changefreq: 'monthly',
  },
  metadata: {
    key: 'metadata',
    path: '/metadata',
    name: 'Edit Metadata',
    navLabel: 'Metadata',
    cardDescription: 'Edit or strip title, author, and hidden PDF info.',
    title: 'Edit or Remove PDF Metadata Online Free | pdflab',
    description:
      'View, edit, or strip PDF metadata including title, author, subject, keywords, creator, producer, and timestamps — 100% privately in your browser.',
    heading: 'Edit Metadata',
    intro: 'Edit or remove the title, author, and other info stored in your PDF.',
    steps: [
      'Upload a PDF file to inspect its existing document properties and timestamps.',
      'Update any metadata fields, or click Clear all and check "Remove created & modified dates" to scrub personal info.',
      'Click Download PDF to save the cleaned file.',
    ],
    faqs: [
      {
        q: 'Does removing metadata also strip hidden XMP data?',
        a: 'Yes. pdflab removes the duplicate XMP metadata stream so PDF viewers cannot display stale author or software information.',
      },
      {
        q: 'Why should I remove PDF metadata before sharing?',
        a: 'PDFs often store your full name, software version, and creation timestamps automatically. Clearing metadata protects your privacy before publishing.',
      },
      {
        q: 'Will editing metadata change the pages inside my PDF?',
        a: 'No. Page content, layout, and quality remain completely untouched.',
      },
    ],
    related: ['forms', 'watermark', 'compress'],
    priority: '0.8',
    changefreq: 'monthly',
  },
  nup: {
    key: 'nup',
    path: '/nup',
    name: 'N-Up Layout',
    navLabel: 'N-Up',
    cardDescription: 'Combine 2, 4, or 6 PDF pages onto a single sheet.',
    title: 'N-Up PDF Layout Free — Put 2, 4 or 6 Pages per Sheet | pdflab',
    description:
      'Arrange 2, 4, or 6 PDF pages onto one sheet for handouts and paper-saving prints. Choose A4, A5, Letter, or Legal with margins, gaps, and live preview.',
    heading: 'N-Up Layout',
    intro: 'Place 2, 4, or 6 PDF pages onto a single sheet for compact handouts and paper-saving prints.',
    steps: [
      'Drop or choose a PDF file to preview the tiled sheet layout.',
      'Select 2-up, 4-up, or 6-up, pick paper size, sheet orientation, margin, page gap, and reading order.',
      'Browse sheets in the live preview and click Download PDF.',
    ],
    faqs: [
      {
        q: 'Does N-Up keep text sharp for printing?',
        a: 'Yes. Source PDF pages are embedded as vector pages rather than raster images, so text remains crisp when printed.',
      },
      {
        q: 'What paper sizes are available for N-Up sheets?',
        a: 'You can generate sheets in A4, A5, Letter, or Legal in either landscape or portrait orientation.',
      },
      {
        q: 'Can I add borders between tiled pages?',
        a: 'Yes. Keep "Draw thin border around each page" enabled to clearly separate mini-pages on each sheet.',
      },
    ],
    related: ['resize', 'crop', 'compress'],
    priority: '0.8',
    changefreq: 'monthly',
  },
  redact: {
    key: 'redact',
    path: '/redact',
    name: 'Redact & Annotate',
    navLabel: 'Redact',
    cardDescription: 'Permanently black out sensitive info, highlight, or add notes.',
    title: 'Redact & Annotate PDF Free — Permanent Blackout | pdflab',
    description:
      'Permanently redact sensitive information from PDFs, highlight passages, or add text notes directly in your browser. Redacted pages are burned in locally.',
    heading: 'Redact & Annotate',
    intro: 'Permanently black out sensitive info, highlight passages, or add text notes directly on your PDF.',
    steps: [
      'Upload a PDF file to view interactive pages.',
      'Choose Redact to drag solid blackout boxes over sensitive data, Highlight to mark key passages, or Text to place notes.',
      'Click Download PDF — pages with redactions are flattened locally so hidden text cannot be copied.',
    ],
    faqs: [
      {
        q: 'Can someone copy text hidden behind a black redaction box?',
        a: 'No. Every page containing a redaction box is permanently rasterized after painting the blackout, completely destroying underlying text and vectors.',
      },
      {
        q: 'What happens to pages that only have highlights or no edits?',
        a: 'Pages without redaction boxes are copied losslessly so all vector text stays sharp and selectable.',
      },
      {
        q: 'Is my confidential PDF uploaded anywhere during redaction?',
        a: 'Never. All rendering and redaction happens 100% locally in your browser.',
      },
    ],
    related: ['sign', 'metadata', 'compress'],
    priority: '0.9',
    changefreq: 'monthly',
  },
  unlock: {
    key: 'unlock',
    path: '/unlock',
    name: 'Unlock PDF',
    navLabel: 'Unlock',
    cardDescription: 'Open password-protected PDFs and remove restrictions.',
    title: 'Unlock PDF Online Free — Remove Password Locally | pdflab',
    description:
      'Decrypt password-protected PDFs or remove print and copy restrictions right in your browser. Your password and document never leave your device.',
    heading: 'Unlock PDF',
    intro: 'Open password-protected PDFs or remove printing and copying restrictions locally in your browser.',
    steps: [
      'Select your protected PDF — pdflab automatically checks whether it requires a password or only has permission restrictions.',
      'Enter the document password if prompted to preview the unlocked file.',
      'Click Download Unlocked PDF to save a password-free copy (then continue directly in any other pdflab tool).',
    ],
    faqs: [
      {
        q: 'Is my PDF password sent to a server?',
        a: 'No. Decryption happens strictly inside your browser memory using pdf.js — neither your file nor your password ever leaves your device.',
      },
      {
        q: 'Can pdflab unlock a PDF if I forgot the open password?',
        a: 'If a PDF only has owner/permission restrictions (no open password), pdflab removes them immediately. If it requires a user open password, you must know the password to decrypt it.',
      },
      {
        q: 'Can I split or merge the PDF right after unlocking it?',
        a: 'Yes. After downloading, use the "Continue in another tool" bar to send the unlocked PDF straight to Split, Merge, Compress, or Sign.',
      },
    ],
    related: ['split', 'merge', 'redact'],
    priority: '0.9',
    changefreq: 'monthly',
  },
  compare: {
    key: 'compare',
    path: '/compare',
    name: 'Compare PDF',
    navLabel: 'Compare',
    cardDescription: 'Spot visual and text differences between two PDFs.',
    title: 'Compare PDF Files Online Free — Visual & Text Diff | pdflab',
    description:
      'Compare two PDF versions side by side, inspect pixel-level visual diff overlays, and review line-by-line text changes — 100% privately in your browser.',
    heading: 'Compare PDF',
    intro: 'Spot visual and text differences between two versions of a PDF side by side.',
    steps: [
      'Drop or choose your Original PDF (A) and Revised PDF (B).',
      'Switch between Side by side, Visual diff overlay, and line-by-line Text diff modes.',
      'Step through pages to review exact visual difference percentages and added or removed lines.',
    ],
    faqs: [
      {
        q: 'What do the red and green highlights mean in Visual diff mode?',
        a: 'Red highlights pixels present only in the Original (PDF A), while green highlights content added or changed in the Revised document (PDF B).',
      },
      {
        q: 'Can I compare PDFs with a different number of pages?',
        a: 'Yes. Compare PDF navigates up to the longer document length and clearly notes when a page exists in only one version.',
      },
      {
        q: 'Are both documents compared locally without uploading?',
        a: 'Yes. Both files are rendered and diffed directly in your browser.',
      },
    ],
    related: ['extract-text', 'merge', 'redact'],
    priority: '0.8',
    changefreq: 'monthly',
  },
  'not-found': {
    key: 'not-found',
    path: '/404.html',
    name: 'Page Not Found',
    title: 'Page Not Found | pdflab',
    description: 'The page you are looking for does not exist on pdflab.',
    noindex: true,
  },
}

export const TOOL_CATEGORIES = [
  { key: 'pages', label: 'Pages', tools: ['split', 'merge', 'organize', 'page-numbers'] },
  { key: 'layout', label: 'Layout', tools: ['compress', 'crop', 'resize', 'nup'] },
  { key: 'edit', label: 'Edit & Sign', tools: ['sign', 'redact', 'watermark', 'forms'] },
  { key: 'convert', label: 'Convert', tools: ['images-to-pdf', 'pdf-to-image', 'extract-text'] },
  { key: 'security', label: 'Security & Inspect', tools: ['unlock', 'compare', 'metadata'] },
]

export const TOOL_LIST = TOOL_ORDER.map((key) => SEO_ROUTES[key])

export function getToolCategory(toolKey) {
  return TOOL_CATEGORIES.find((category) => category.tools.includes(toolKey))?.label || ''
}

export function getCanonicalUrl(path) {
  if (!path || path === '/') return `${SITE_URL}/`
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

export function buildStructuredData(routeMeta) {
  if (!routeMeta || routeMeta.noindex) return null

  const url = getCanonicalUrl(routeMeta.path)

  if (routeMeta.key === 'home') {
    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebSite',
          name: SITE_NAME,
          url: `${SITE_URL}/`,
          description: routeMeta.description,
        },
        {
          '@type': 'WebApplication',
          name: SITE_NAME,
          url: `${SITE_URL}/`,
          applicationCategory: 'UtilitiesApplication',
          operatingSystem: 'Any',
          browserRequirements: 'Requires JavaScript',
          description: routeMeta.description,
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
          },
        },
        {
          '@type': 'ItemList',
          name: 'pdflab PDF Tools',
          itemListElement: TOOL_LIST.map((tool, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: tool.name,
            url: getCanonicalUrl(tool.path),
          })),
        },
        {
          '@type': 'FAQPage',
          mainEntity: HOME_FAQS.map((item) => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.a,
            },
          })),
        },
      ],
    }
  }

  const graph = [
    {
      '@type': 'WebApplication',
      name: `${routeMeta.name} — ${SITE_NAME}`,
      url,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any',
      browserRequirements: 'Requires JavaScript',
      description: routeMeta.description,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: SITE_NAME,
          item: `${SITE_URL}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: routeMeta.name,
          item: url,
        },
      ],
    },
  ]

  if (routeMeta.faqs?.length) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: routeMeta.faqs.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a,
        },
      })),
    })
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  }
}
