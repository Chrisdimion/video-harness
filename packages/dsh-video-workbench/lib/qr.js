import qrcode from './vendor/qrcode-generator.mjs'

/** Black-on-white GIF so the code stays scannable under any theme. */
export function qrImage(text, cell = 5, margin = 20) {
  const code = qrcode(0, 'M')
  code.addData(text, 'Byte')
  code.make()
  return code.createDataURL(cell, margin)
}
