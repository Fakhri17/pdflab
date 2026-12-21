import {
  PDFCheckBox,
  PDFDocument,
  PDFDropdown,
  PDFOptionList,
  PDFRadioGroup,
  PDFTextField,
} from 'pdf-lib'
import { readFileAsArrayBuffer } from '@/utils/file'

function getFieldPage(field, pageRefMap) {
  try {
    const widgets = field.acroField.getWidgets()
    for (const widget of widgets) {
      const pageRef = widget.P()
      if (pageRef?.tag && pageRefMap.has(pageRef.tag)) return pageRefMap.get(pageRef.tag)
    }
  } catch {
    return null
  }
  return null
}

function describeField(field, pageRefMap) {
  const base = {
    name: field.getName(),
    readOnly: field.isReadOnly(),
    page: getFieldPage(field, pageRefMap),
  }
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
    return {
      ...base,
      type: 'dropdown',
      options: field.getOptions(),
      value: field.getSelected()[0] || '',
    }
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
  if (field instanceof PDFTextField) {
    field.setText(String(value ?? ''))
  } else if (field instanceof PDFCheckBox) {
    if (value) field.check()
    else field.uncheck()
  } else if (field instanceof PDFRadioGroup) {
    if (value) field.select(value)
    else field.clear()
  } else if (field instanceof PDFDropdown) {
    if (value) field.select(value)
    else field.clear()
  } else if (field instanceof PDFOptionList) {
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
    const pageRefMap = new Map(pdf.getPages().map((page, index) => [page.ref.tag, index + 1]))
    return pdf
      .getForm()
      .getFields()
      .map((field) => describeField(field, pageRefMap))
      .filter(Boolean)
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
        throw new Error(
          'Some characters are not supported by the form font, such as emoji or non-Latin letters.',
          { cause: caught },
        )
      }
      if (/maxLength|max length/i.test(message)) {
        throw new Error('Some fields exceed their character limit.', { cause: caught })
      }
      throw caught
    }
  }

  return { readForm, fillForm }
}
