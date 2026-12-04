import {
  PDFCheckBox,
  PDFDocument,
  PDFDropdown,
  PDFOptionList,
  PDFRadioGroup,
  PDFTextField,
} from 'pdf-lib'
import { readFileAsArrayBuffer } from '@/utils/file'

function describeField(field) {
  const base = { name: field.getName(), readOnly: field.isReadOnly() }
  if (field instanceof PDFTextField) {
    return {
      ...base,
      type: 'text',
      value: field.getText() || '',
      multiline: field.isMultiline(),
      maxLength: field.getMaxLength(),
    }
  }
  if (field instanceof PDFCheckBox) return { ...base, type: 'checkbox', value: field.isChecked() }
  if (field instanceof PDFRadioGroup) {
    return { ...base, type: 'radio', options: field.getOptions(), value: field.getSelected() || '' }
  }
  if (field instanceof PDFDropdown) {
    return { ...base, type: 'dropdown', options: field.getOptions(), value: field.getSelected()[0] || '' }
  }
  if (field instanceof PDFOptionList) {
    return {
      ...base,
      type: 'list',
      options: field.getOptions(),
      value: field.getSelected(),
      multiple: field.isMultiselect(),
    }
  }
  return null
}

function applyValue(field, value) {
  if (field instanceof PDFTextField) field.setText(String(value ?? ''))
  else if (field instanceof PDFCheckBox) (value ? field.check() : field.uncheck())
  else if (field instanceof PDFRadioGroup) (value ? field.select(value) : field.clear())
  else if (field instanceof PDFDropdown) (value ? field.select(value) : field.clear())
  else if (field instanceof PDFOptionList) {
    const selected = [value].flat().filter(Boolean)
    if (selected.length) field.select(selected)
    else field.clear()
  }
}

async function loadPdf(file) {
  if (!file) throw new Error('No PDF file selected.')
  return PDFDocument.load(await readFileAsArrayBuffer(file))
}

export function usePdfForm() {
  async function readForm(file) {
    const pdf = await loadPdf(file)
    return pdf.getForm().getFields().map(describeField).filter(Boolean)
  }

  async function fillForm(file, values, { flatten = false } = {}) {
    const pdf = await loadPdf(file)
    const form = pdf.getForm()
    try {
      for (const field of form.getFields()) {
        const name = field.getName()
        if (field.isReadOnly() || !(name in values)) continue
        applyValue(field, values[name])
      }
      if (flatten) form.flatten()
      return new Blob([await pdf.save()], { type: 'application/pdf' })
    } catch (caught) {
      const message = caught?.message || ''
      if (/WinAnsi|cannot encode/i.test(message)) {
        throw new Error('Some characters are not supported by the form font, such as emoji or non-Latin letters.', {
          cause: caught,
        })
      }
      if (/maxLength|max length/i.test(message)) {
        throw new Error('Some fields exceed their character limit.', { cause: caught })
      }
      throw caught
    }
  }

  return { readForm, fillForm }
}
