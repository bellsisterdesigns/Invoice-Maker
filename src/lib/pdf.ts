import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import type { BusinessProfile, DocumentRecord } from '../types'
import { computeTotals, lineTotal } from './calc'
import { docLabel, formatDate, money, termsLabel } from './format'

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  const n = Number.parseInt(full, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function pdfFilename(doc: DocumentRecord): string {
  return `${doc.number}.pdf`
}

export async function buildPdf(doc: DocumentRecord, business: BusinessProfile): Promise<jsPDF> {
  const pdf = new jsPDF({ unit: 'pt', format: 'letter' })
  const pageW = pdf.internal.pageSize.getWidth()
  const margin = 40
  const accent = hexToRgb(business.accentColor || '#C4784A')
  const totals = computeTotals(doc)
  const template = business.template
  let y = 40

  if (template === 'modern') {
    pdf.setFillColor(...accent)
    pdf.rect(0, 0, pageW, 86, 'F')
    pdf.setTextColor(255, 255, 255)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(20)
    pdf.text(business.name || 'Invoice Maker', margin, 38)
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(10)
    pdf.text(docLabel(doc.type).toUpperCase(), margin, 58)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(16)
    pdf.text(doc.number, pageW - margin, 42, { align: 'right' })
    y = 110
  } else if (template === 'classic') {
    pdf.setDrawColor(...accent)
    pdf.setLineWidth(3)
    pdf.line(margin, 36, pageW - margin, 36)
    pdf.setTextColor(30, 30, 30)
    pdf.setFont('times', 'bold')
    pdf.setFontSize(22)
    pdf.text(business.name || 'Invoice Maker', margin, 62)
    pdf.setFont('times', 'normal')
    pdf.setFontSize(12)
    pdf.text(`${docLabel(doc.type)} ${doc.number}`, pageW - margin, 62, { align: 'right' })
    y = 84
  } else {
    pdf.setTextColor(30, 30, 30)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(18)
    pdf.text(business.name || 'Invoice Maker', margin, 48)
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(11)
    pdf.setTextColor(...accent)
    pdf.text(`${docLabel(doc.type)} ${doc.number}`, pageW - margin, 48, { align: 'right' })
    y = 70
  }

  if (business.logo) {
    try {
      const format = business.logo.includes('image/png') ? 'PNG' : 'JPEG'
      pdf.addImage(business.logo, format, pageW - margin - 64, template === 'modern' ? 14 : y - 28, 64, 40)
    } catch {
      /* logo is optional */
    }
  }

  pdf.setTextColor(70, 70, 70)
  pdf.setFont(template === 'classic' ? 'times' : 'helvetica', 'normal')
  pdf.setFontSize(9)
  const bizLines = [business.address, [business.email, business.phone].filter(Boolean).join(' · '), business.website].filter(Boolean)
  bizLines.forEach((line) => {
    pdf.text(String(line), margin, y)
    y += 12
  })

  y += 10
  pdf.setTextColor(30, 30, 30)
  pdf.setFont(template === 'classic' ? 'times' : 'helvetica', 'bold')
  pdf.setFontSize(11)
  pdf.text('Bill to', margin, y)
  pdf.text('Details', pageW / 2, y)
  y += 14
  pdf.setFont(template === 'classic' ? 'times' : 'helvetica', 'normal')
  pdf.setFontSize(10)
  const clientLines = [
    doc.client.name,
    doc.client.company,
    doc.client.address,
    doc.client.email,
    doc.client.phone,
  ].filter(Boolean)
  const detailLines = [
    `Issue date: ${formatDate(doc.issueDate)}`,
    doc.type === 'invoice' ? `Due date: ${formatDate(doc.dueDate)}` : '',
    `Terms: ${termsLabel(doc.paymentTerms)}`,
    doc.convertedFrom ? `Converted from ${doc.convertedFrom}` : '',
  ].filter(Boolean)
  const block = Math.max(clientLines.length, detailLines.length, 1)
  for (let i = 0; i < block; i += 1) {
    if (clientLines[i]) pdf.text(String(clientLines[i]), margin, y)
    if (detailLines[i]) pdf.text(String(detailLines[i]), pageW / 2, y)
    y += 13
  }

  y += 8
  autoTable(pdf, {
    startY: y,
    head: [['Description', 'Qty', 'Rate', 'Amount']],
    body: doc.items.map((item) => [
      [item.name, item.description].filter(Boolean).join('\n') || 'Item',
      `${item.quantity}${item.unit ? ` ${item.unit}` : ''}`,
      money(item.unitPrice, business),
      money(lineTotal(item), business),
    ]),
    styles: { font: template === 'classic' ? 'times' : 'helvetica', fontSize: 9, cellPadding: 6 },
    headStyles: {
      fillColor: template === 'minimal' ? [245, 245, 245] : accent,
      textColor: template === 'minimal' ? [40, 40, 40] : [255, 255, 255],
    },
    columnStyles: {
      1: { halign: 'right', cellWidth: 70 },
      2: { halign: 'right', cellWidth: 80 },
      3: { halign: 'right', cellWidth: 80 },
    },
    margin: { left: margin, right: margin },
  })

  const tableDoc = pdf as jsPDF & { lastAutoTable?: { finalY: number } }
  y = (tableDoc.lastAutoTable?.finalY || y) + 18
  const right = pageW - margin
  const labelX = right - 180
  const rows: [string, string][] = [
    ['Subtotal', money(totals.subtotal, business)],
  ]
  if (totals.discount > 0) rows.push(['Discount', `-${money(totals.discount, business)}`])
  rows.push([
    `${doc.taxMode === 'inclusive' ? 'Tax included' : 'Tax'} (${doc.taxRate || 0}%)`,
    money(totals.tax, business),
  ])
  if (totals.shipping > 0) rows.push(['Shipping / fee', money(totals.shipping, business)])
  rows.push(['Total', money(totals.total, business)])
  if (doc.type === 'invoice') {
    rows.push(['Amount paid', money(totals.amountPaid, business)])
    rows.push(['Balance due', money(totals.balance, business)])
  }

  pdf.setFontSize(10)
  rows.forEach(([label, value], index) => {
    const bold = label === 'Total' || label === 'Balance due'
    pdf.setFont(template === 'classic' ? 'times' : 'helvetica', bold ? 'bold' : 'normal')
    pdf.setTextColor(bold ? accent[0] : 50, bold ? accent[1] : 50, bold ? accent[2] : 50)
    pdf.text(label, labelX, y)
    pdf.text(value, right, y, { align: 'right' })
    y += index === rows.length - 1 ? 18 : 14
  })

  const methods = business.paymentMethods.filter((m) => m.enabled)
  if (methods.length) {
    y += 8
    pdf.setTextColor(30, 30, 30)
    pdf.setFont(template === 'classic' ? 'times' : 'helvetica', 'bold')
    pdf.setFontSize(11)
    pdf.text('Payment methods', margin, y)
    y += 14
    pdf.setFont(template === 'classic' ? 'times' : 'helvetica', 'normal')
    pdf.setFontSize(9)
    methods.forEach((method) => {
      const line = method.details ? `${method.label}: ${method.details}` : method.label
      const wrapped = pdf.splitTextToSize(line, pageW - margin * 2)
      pdf.text(wrapped, margin, y)
      y += wrapped.length * 12
    })
  }

  if (doc.notes) {
    y += 8
    pdf.setFont(template === 'classic' ? 'times' : 'helvetica', 'bold')
    pdf.setFontSize(11)
    pdf.setTextColor(30, 30, 30)
    pdf.text('Notes', margin, y)
    y += 14
    pdf.setFont(template === 'classic' ? 'times' : 'helvetica', 'normal')
    pdf.setFontSize(9)
    const notes = pdf.splitTextToSize(doc.notes, pageW - margin * 2)
    pdf.text(notes, margin, y)
    y += notes.length * 12
  }

  if (business.signature) {
    y += 16
    try {
      const format = business.signature.includes('image/png') ? 'PNG' : 'JPEG'
      pdf.addImage(business.signature, format, margin, y, 140, 48)
      y += 54
      pdf.setFontSize(8)
      pdf.setTextColor(90, 90, 90)
      pdf.text('Authorized signature', margin, y)
    } catch {
      /* signature is optional */
    }
  }

  return pdf
}

export async function pdfBlob(doc: DocumentRecord, business: BusinessProfile): Promise<Blob> {
  const pdf = await buildPdf(doc, business)
  return pdf.output('blob')
}

export async function downloadPdf(doc: DocumentRecord, business: BusinessProfile) {
  const pdf = await buildPdf(doc, business)
  pdf.save(pdfFilename(doc))
}
