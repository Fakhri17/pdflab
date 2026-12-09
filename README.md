# pdflab

Client-side PDF toolkit built with Vue 3, Vite, Pinia, Tailwind CSS v4, pdf.js, and pdf-lib.

## Development

```sh
npm install
npm run dev
```

## Architecture

- `src/components/shared`: reusable UI primitives such as upload and progress states
- `src/components/layout`: application shell components
- `src/features/<tool>`: tool-specific components and exports
- `src/composables`: stateless PDF processing logic
- `src/stores`: Pinia state per tool
- `src/views`: route-level pages
- `src/utils`: framework-independent helpers

All PDF reading, thumbnail rendering, splitting, zipping, and downloading happens locally in the browser.

## Credits

Domain by [Dahono](https://dahono.com/id/)

## License

This project is dual-licensed under either the [MIT License](LICENSE-MIT) or the [GNU General Public License v3.0](LICENSE-GPL), at your option.

Unless explicitly stated otherwise, any contribution intentionally submitted for inclusion in this repository is accepted under both licenses (MIT and GPL-3.0).

Note: The **itools / pdflabs** names, logos, and branding are not covered by these licenses.
