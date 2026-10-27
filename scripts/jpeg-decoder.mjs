/**
 * Pure JavaScript JPEG Decoder
 * Based on jpeg-js (BSD-3-Clause) by Eugene Ware / notmasteryet
 * Supports Baseline and Progressive DCT JPEG images, YCbCr, Greyscale, CMYK.
 */

const dctZigZag = new Int32Array([
  0,
  1, 8,
  16, 9, 2,
  3, 10, 17, 24,
  32, 25, 18, 11, 4,
  5, 12, 19, 26, 33, 40,
  48, 41, 34, 27, 20, 13, 6,
  7, 14, 21, 28, 35, 42, 49, 56,
  57, 50, 43, 36, 29, 22, 15,
  23, 30, 37, 44, 51, 58,
  59, 52, 45, 38, 31,
  39, 46, 53, 60,
  61, 54, 47,
  55, 62,
  63
])

const dctCos1 = 4017
const dctSin1 = 799
const dctCos3 = 3406
const dctSin3 = 2276
const dctCos6 = 1567
const dctSin6 = 3784
const dctSqrt2 = 5793
const dctSqrt1d2 = 2896

function buildHuffmanTable(codeLengths, values) {
  let k = 0
  const code = []
  let length = 16
  while (length > 0 && !codeLengths[length - 1]) length--
  code.push({ children: [], index: 0 })
  let p = code[0]
  let q
  for (let i = 0; i < length; i++) {
    for (let j = 0; j < codeLengths[i]; j++) {
      p = code.pop()
      p.children[p.index] = values[k]
      while (p.index > 0) {
        if (code.length === 0)
          throw new Error("Could not recreate Huffman Table")
        p = code.pop()
      }
      p.index++
      code.push(p)
      while (code.length <= i) {
        code.push((q = { children: [], index: 0 }))
        p.children[p.index] = q.children
        p = q
      }
      k++
    }
    if (i + 1 < length) {
      code.push((q = { children: [], index: 0 }))
      p.children[p.index] = q.children
      p = q
    }
  }
  return code[0].children
}

function decodeScan(
  data,
  offset,
  frame,
  components,
  resetInterval,
  spectralStart,
  spectralEnd,
  successivePrev,
  successive,
  opts,
) {
  const mcusPerLine = frame.mcusPerLine
  const progressive = frame.progressive

  const startOffset = offset
  let bitsData = 0
  let bitsCount = 0

  function readBit() {
    if (bitsCount > 0) {
      bitsCount--
      return (bitsData >> bitsCount) & 1
    }
    bitsData = data[offset++]
    if (bitsData === 0xff) {
      const nextByte = data[offset++]
      if (nextByte) {
        throw new Error(
          "unexpected marker: " + ((bitsData << 8) | nextByte).toString(16),
        )
      }
    }
    bitsCount = 7
    return bitsData >>> 7
  }
  function decodeHuffman(tree) {
    let node = tree
    let bit
    while ((bit = readBit()) !== null) {
      node = node[bit]
      if (typeof node === "number") return node
      if (typeof node !== "object") throw new Error("invalid huffman sequence")
    }
    return null
  }
  function receive(length) {
    let n = 0
    while (length > 0) {
      const bit = readBit()
      if (bit === null) return
      n = (n << 1) | bit
      length--
    }
    return n
  }
  function receiveAndExtend(length) {
    const n = receive(length)
    if (n >= 1 << (length - 1)) return n
    return n + (-1 << length) + 1
  }
  function decodeBaseline(component, zz) {
    const t = decodeHuffman(component.huffmanTableDC)
    const diff = t === 0 ? 0 : receiveAndExtend(t)
    zz[0] = component.pred += diff
    let k = 1
    while (k < 64) {
      const rs = decodeHuffman(component.huffmanTableAC)
      const s = rs & 15
      const r = rs >> 4
      if (s === 0) {
        if (r < 15) break
        k += 16
        continue
      }
      k += r
      const z = dctZigZag[k]
      zz[z] = receiveAndExtend(s)
      k++
    }
  }
  function decodeDCFirst(component, zz) {
    const t = decodeHuffman(component.huffmanTableDC)
    const diff = t === 0 ? 0 : receiveAndExtend(t) << successive
    zz[0] = component.pred += diff
  }
  function decodeDCSuccessive(component, zz) {
    zz[0] |= readBit() << successive
  }
  let eobrun = 0
  function decodeACFirst(component, zz) {
    if (eobrun > 0) {
      eobrun--
      return
    }
    let k = spectralStart
    const e = spectralEnd
    while (k <= e) {
      const rs = decodeHuffman(component.huffmanTableAC)
      const s = rs & 15
      const r = rs >> 4
      if (s === 0) {
        if (r < 15) {
          eobrun = receive(r) + (1 << r) - 1
          break
        }
        k += 16
        continue
      }
      k += r
      const z = dctZigZag[k]
      zz[z] = receiveAndExtend(s) * (1 << successive)
      k++
    }
  }
  let successiveACState = 0
  let successiveACNextValue
  function decodeACSuccessive(component, zz) {
    let k = spectralStart
    const e = spectralEnd
    let r = 0
    while (k <= e) {
      const z = dctZigZag[k]
      const direction = zz[z] < 0 ? -1 : 1
      switch (successiveACState) {
        case 0: {
          const rs = decodeHuffman(component.huffmanTableAC)
          const s = rs & 15
          r = rs >> 4
          if (s === 0) {
            if (r < 15) {
              eobrun = receive(r) + (1 << r)
              successiveACState = 4
            } else {
              r = 16
              successiveACState = 1
            }
          } else {
            if (s !== 1) throw new Error("invalid ACn encoding")
            successiveACNextValue = receiveAndExtend(s)
            successiveACState = r ? 2 : 3
          }
          continue
        }
        case 1:
        case 2:
          if (zz[z]) zz[z] += (readBit() << successive) * direction
          else {
            r--
            if (r === 0) successiveACState = successiveACState === 2 ? 3 : 0
          }
          break
        case 3:
          if (zz[z]) zz[z] += (readBit() << successive) * direction
          else {
            zz[z] = successiveACNextValue << successive
            successiveACState = 0
          }
          break
        case 4:
          if (zz[z]) zz[z] += (readBit() << successive) * direction
          break
      }
      k++
    }
    if (successiveACState === 4) {
      eobrun--
      if (eobrun === 0) successiveACState = 0
    }
  }
  function decodeMcu(component, decode, mcu, row, col) {
    const mcuRow = (mcu / mcusPerLine) | 0
    const mcuCol = mcu % mcusPerLine
    const blockRow = mcuRow * component.v + row
    const blockCol = mcuCol * component.h + col
    if (component.blocks[blockRow] === undefined && opts.tolerantDecoding)
      return
    decode(component, component.blocks[blockRow][blockCol])
  }
  function decodeBlock(component, decode, mcu) {
    const blockRow = (mcu / component.blocksPerLine) | 0
    const blockCol = mcu % component.blocksPerLine
    if (component.blocks[blockRow] === undefined && opts.tolerantDecoding)
      return
    decode(component, component.blocks[blockRow][blockCol])
  }

  const componentsLength = components.length
  let component
  let decodeFn
  if (progressive) {
    if (spectralStart === 0)
      decodeFn = successivePrev === 0 ? decodeDCFirst : decodeDCSuccessive
    else decodeFn = successivePrev === 0 ? decodeACFirst : decodeACSuccessive
  } else {
    decodeFn = decodeBaseline
  }

  let mcu = 0
  let marker
  let mcuExpected
  if (componentsLength === 1) {
    mcuExpected = components[0].blocksPerLine * components[0].blocksPerColumn
  } else {
    mcuExpected = mcusPerLine * frame.mcusPerColumn
  }
  if (!resetInterval) resetInterval = mcuExpected

  let h, v
  while (mcu < mcuExpected) {
    for (let i = 0; i < componentsLength; i++) components[i].pred = 0
    eobrun = 0

    if (componentsLength === 1) {
      component = components[0]
      for (let n = 0; n < resetInterval; n++) {
        decodeBlock(component, decodeFn, mcu)
        mcu++
      }
    } else {
      for (let n = 0; n < resetInterval; n++) {
        for (let i = 0; i < componentsLength; i++) {
          component = components[i]
          h = component.h
          v = component.v
          for (let j = 0; j < v; j++) {
            for (let k = 0; k < h; k++) {
              decodeMcu(component, decodeFn, mcu, j, k)
            }
          }
        }
        mcu++
        if (mcu === mcuExpected) break
      }
    }

    if (mcu === mcuExpected) {
      do {
        if (data[offset] === 0xff) {
          if (data[offset + 1] !== 0x00) {
            break
          }
        }
        offset += 1
      } while (offset < data.length - 2)
    }

    bitsCount = 0
    marker = (data[offset] << 8) | data[offset + 1]
    if (marker < 0xff00) {
      throw new Error("marker was not found")
    }

    if (marker >= 0xffd0 && marker <= 0xffd7) {
      offset += 2
    } else break
  }

  return offset - startOffset
}

function buildComponentData(frame, component) {
  const lines = []
  const blocksPerLine = component.blocksPerLine
  const blocksPerColumn = component.blocksPerColumn
  const samplesPerLine = blocksPerLine << 3
  const R = new Int32Array(64)
  const r = new Uint8Array(64)

  function quantizeAndInverse(zz, dataOut, dataIn) {
    const qt = component.quantizationTable
    let v0, v1, v2, v3, v4, v5, v6, v7, t
    const p = dataIn

    for (let i = 0; i < 64; i++) p[i] = zz[i] * qt[i]

    for (let i = 0; i < 8; ++i) {
      const row = 8 * i
      if (
        p[1 + row] === 0 &&
        p[2 + row] === 0 &&
        p[3 + row] === 0 &&
        p[4 + row] === 0 &&
        p[5 + row] === 0 &&
        p[6 + row] === 0 &&
        p[7 + row] === 0
      ) {
        t = (dctSqrt2 * p[0 + row] + 512) >> 10
        p[0 + row] = t
        p[1 + row] = t
        p[2 + row] = t
        p[3 + row] = t
        p[4 + row] = t
        p[5 + row] = t
        p[6 + row] = t
        p[7 + row] = t
        continue
      }

      v0 = (dctSqrt2 * p[0 + row] + 128) >> 8
      v1 = (dctSqrt2 * p[4 + row] + 128) >> 8
      v2 = p[2 + row]
      v3 = p[6 + row]
      v4 = (dctSqrt1d2 * (p[1 + row] - p[7 + row]) + 128) >> 8
      v7 = (dctSqrt1d2 * (p[1 + row] + p[7 + row]) + 128) >> 8
      v5 = p[3 + row] << 4
      v6 = p[5 + row] << 4

      t = (v0 - v1 + 1) >> 1
      v0 = (v0 + v1 + 1) >> 1
      v1 = t
      t = (v2 * dctSin6 + v3 * dctCos6 + 128) >> 8
      v2 = (v2 * dctCos6 - v3 * dctSin6 + 128) >> 8
      v3 = t
      t = (v4 - v6 + 1) >> 1
      v4 = (v4 + v6 + 1) >> 1
      v6 = t
      t = (v7 + v5 + 1) >> 1
      v5 = (v7 - v5 + 1) >> 1
      v7 = t

      t = (v0 - v3 + 1) >> 1
      v0 = (v0 + v3 + 1) >> 1
      v3 = t
      t = (v1 - v2 + 1) >> 1
      v1 = (v1 + v2 + 1) >> 1
      v2 = t
      t = (v4 * dctSin3 + v7 * dctCos3 + 2048) >> 12
      v4 = (v4 * dctCos3 - v7 * dctSin3 + 2048) >> 12
      v7 = t
      t = (v5 * dctSin1 + v6 * dctCos1 + 2048) >> 12
      v5 = (v5 * dctCos1 - v6 * dctSin1 + 2048) >> 12
      v6 = t

      p[0 + row] = v0 + v7
      p[7 + row] = v0 - v7
      p[1 + row] = v1 + v6
      p[6 + row] = v1 - v6
      p[2 + row] = v2 + v5
      p[5 + row] = v2 - v5
      p[3 + row] = v3 + v4
      p[4 + row] = v3 - v4
    }

    for (let i = 0; i < 8; ++i) {
      const col = i
      if (
        p[1 * 8 + col] === 0 &&
        p[2 * 8 + col] === 0 &&
        p[3 * 8 + col] === 0 &&
        p[4 * 8 + col] === 0 &&
        p[5 * 8 + col] === 0 &&
        p[6 * 8 + col] === 0 &&
        p[7 * 8 + col] === 0
      ) {
        t = (dctSqrt2 * dataIn[i + 0] + 8192) >> 14
        p[0 * 8 + col] = t
        p[1 * 8 + col] = t
        p[2 * 8 + col] = t
        p[3 * 8 + col] = t
        p[4 * 8 + col] = t
        p[5 * 8 + col] = t
        p[6 * 8 + col] = t
        p[7 * 8 + col] = t
        continue
      }

      v0 = (dctSqrt2 * p[0 * 8 + col] + 2048) >> 12
      v1 = (dctSqrt2 * p[4 * 8 + col] + 2048) >> 12
      v2 = p[2 * 8 + col]
      v3 = p[6 * 8 + col]
      v4 = (dctSqrt1d2 * (p[1 * 8 + col] - p[7 * 8 + col]) + 2048) >> 12
      v7 = (dctSqrt1d2 * (p[1 * 8 + col] + p[7 * 8 + col]) + 2048) >> 12
      v5 = p[3 * 8 + col]
      v6 = p[5 * 8 + col]

      t = (v0 - v1 + 1) >> 1
      v0 = (v0 + v1 + 1) >> 1
      v1 = t
      t = (v2 * dctSin6 + v3 * dctCos6 + 2048) >> 12
      v2 = (v2 * dctCos6 - v3 * dctSin6 + 2048) >> 12
      v3 = t
      t = (v4 - v6 + 1) >> 1
      v4 = (v4 + v6 + 1) >> 1
      v6 = t
      t = (v7 + v5 + 1) >> 1
      v5 = (v7 - v5 + 1) >> 1
      v7 = t

      t = (v0 - v3 + 1) >> 1
      v0 = (v0 + v3 + 1) >> 1
      v3 = t
      t = (v1 - v2 + 1) >> 1
      v1 = (v1 + v2 + 1) >> 1
      v2 = t
      t = (v4 * dctSin3 + v7 * dctCos3 + 2048) >> 12
      v4 = (v4 * dctCos3 - v7 * dctSin3 + 2048) >> 12
      v7 = t
      t = (v5 * dctSin1 + v6 * dctCos1 + 2048) >> 12
      v5 = (v5 * dctCos1 - v6 * dctSin1 + 2048) >> 12
      v6 = t

      p[0 * 8 + col] = v0 + v7
      p[7 * 8 + col] = v0 - v7
      p[1 * 8 + col] = v1 + v6
      p[6 * 8 + col] = v1 - v6
      p[2 * 8 + col] = v2 + v5
      p[5 * 8 + col] = v2 - v5
      p[3 * 8 + col] = v3 + v4
      p[4 * 8 + col] = v3 - v4
    }

    for (let i = 0; i < 64; ++i) {
      const sample = 128 + ((p[i] + 8) >> 4)
      dataOut[i] = sample < 0 ? 0 : sample > 0xff ? 0xff : sample
    }
  }

  for (let blockRow = 0; blockRow < blocksPerColumn; blockRow++) {
    const scanLine = blockRow << 3
    for (let i = 0; i < 8; i++) lines.push(new Uint8Array(samplesPerLine))
    for (let blockCol = 0; blockCol < blocksPerLine; blockCol++) {
      quantizeAndInverse(component.blocks[blockRow][blockCol], r, R)
      let offset = 0
      const sample = blockCol << 3
      for (let j = 0; j < 8; j++) {
        const line = lines[scanLine + j]
        for (let i = 0; i < 8; i++) line[sample + i] = r[offset++]
      }
    }
  }
  return lines
}

function clampTo8bit(a) {
  return a < 0 ? 0 : a > 255 ? 255 : a
}

export function decodeJpeg(data, opts = {}) {
  let offset = 0
  function readUint16() {
    const value = (data[offset] << 8) | data[offset + 1]
    offset += 2
    return value
  }
  function readDataBlock() {
    const length = readUint16()
    const array = data.subarray(offset, offset + length - 2)
    offset += array.length
    return array
  }
  function prepareComponents(frame) {
    let maxH = 0
    let maxV = 0
    let component
    for (const componentId in frame.components) {
      if (Object.prototype.hasOwnProperty.call(frame.components, componentId)) {
        component = frame.components[componentId]
        if (maxH < component.h) maxH = component.h
        if (maxV < component.v) maxV = component.v
      }
    }
    const mcusPerLine = Math.ceil(frame.samplesPerLine / 8 / maxH)
    const mcusPerColumn = Math.ceil(frame.scanLines / 8 / maxV)
    for (const componentId in frame.components) {
      if (Object.prototype.hasOwnProperty.call(frame.components, componentId)) {
        component = frame.components[componentId]
        const blocksPerLine = Math.ceil(
          ((Math.ceil(frame.samplesPerLine / 8) * component.h) / maxH),
        )
        const blocksPerColumn = Math.ceil(
          ((Math.ceil(frame.scanLines / 8) * component.v) / maxV),
        )
        const blocksPerLineForMcu = mcusPerLine * component.h
        const blocksPerColumnForMcu = mcusPerColumn * component.v
        const blocks = []

        for (let i = 0; i < blocksPerColumnForMcu; i++) {
          const row = []
          for (let j = 0; j < blocksPerLineForMcu; j++)
            row.push(new Int32Array(64))
          blocks.push(row)
        }
        component.blocksPerLine = blocksPerLine
        component.blocksPerColumn = blocksPerColumn
        component.blocks = blocks
      }
    }
    frame.maxH = maxH
    frame.maxV = maxV
    frame.mcusPerLine = mcusPerLine
    frame.mcusPerColumn = mcusPerColumn
  }

  let jfif = null
  let adobe = null
  let frame
  let resetInterval
  const quantizationTables = []
  const frames = []
  const huffmanTablesAC = []
  const huffmanTablesDC = []
  let fileMarker = readUint16()
  let malformedDataOffset = -1

  if (fileMarker !== 0xffd8) {
    throw new Error("SOI not found")
  }

  fileMarker = readUint16()
  while (fileMarker !== 0xffd9) {
    switch (fileMarker) {
      case 0xff00:
        break
      case 0xffe0:
      case 0xffe1:
      case 0xffe2:
      case 0xffe3:
      case 0xffe4:
      case 0xffe5:
      case 0xffe6:
      case 0xffe7:
      case 0xffe8:
      case 0xffe9:
      case 0xffea:
      case 0xffeb:
      case 0xffec:
      case 0xffed:
      case 0xffee:
      case 0xffef:
      case 0xfffe: {
        const appData = readDataBlock()
        if (fileMarker === 0xffe0) {
          if (
            appData[0] === 0x4a &&
            appData[1] === 0x46 &&
            appData[2] === 0x49 &&
            appData[3] === 0x46 &&
            appData[4] === 0
          ) {
            jfif = {
              version: { major: appData[5], minor: appData[6] },
              densityUnits: appData[7],
              xDensity: (appData[8] << 8) | appData[9],
              yDensity: (appData[10] << 8) | appData[11],
              thumbWidth: appData[12],
              thumbHeight: appData[13],
            }
          }
        }
        if (fileMarker === 0xffee) {
          if (
            appData[0] === 0x41 &&
            appData[1] === 0x64 &&
            appData[2] === 0x6f &&
            appData[3] === 0x62 &&
            appData[4] === 0x65 &&
            appData[5] === 0
          ) {
            adobe = {
              version: appData[6],
              flags0: (appData[7] << 8) | appData[8],
              flags1: (appData[9] << 8) | appData[10],
              transformCode: appData[11],
            }
          }
        }
        break
      }

      case 0xffdb: {
        const quantizationTablesLength = readUint16()
        const quantizationTablesEnd = quantizationTablesLength + offset - 2
        while (offset < quantizationTablesEnd) {
          const quantizationTableSpec = data[offset++]
          const tableData = new Int32Array(64)
          if (quantizationTableSpec >> 4 === 0) {
            for (let j = 0; j < 64; j++) {
              const z = dctZigZag[j]
              tableData[z] = data[offset++]
            }
          } else if (quantizationTableSpec >> 4 === 1) {
            for (let j = 0; j < 64; j++) {
              const z = dctZigZag[j]
              tableData[z] = readUint16()
            }
          } else throw new Error("DQT: invalid table spec")
          quantizationTables[quantizationTableSpec & 15] = tableData
        }
        break
      }

      case 0xffc0:
      case 0xffc1:
      case 0xffc2: {
        readUint16()
        frame = {}
        frame.extended = fileMarker === 0xffc1
        frame.progressive = fileMarker === 0xffc2
        frame.precision = data[offset++]
        frame.scanLines = readUint16()
        frame.samplesPerLine = readUint16()
        frame.components = {}
        frame.componentsOrder = []

        const componentsCount = data[offset++]
        for (let i = 0; i < componentsCount; i++) {
          const componentId = data[offset]
          const h = data[offset + 1] >> 4
          const v = data[offset + 1] & 15
          const qId = data[offset + 2]
          frame.componentsOrder.push(componentId)
          frame.components[componentId] = {
            h: h,
            v: v,
            quantizationIdx: qId,
          }
          offset += 3
        }
        prepareComponents(frame)
        frames.push(frame)
        break
      }

      case 0xffc4: {
        const huffmanLength = readUint16()
        for (let i = 2; i < huffmanLength; ) {
          const huffmanTableSpec = data[offset++]
          const codeLengths = new Uint8Array(16)
          let codeLengthSum = 0
          for (let j = 0; j < 16; j++, offset++) {
            codeLengthSum += codeLengths[j] = data[offset]
          }
          const huffmanValues = new Uint8Array(codeLengthSum)
          for (let j = 0; j < codeLengthSum; j++, offset++)
            huffmanValues[j] = data[offset]
          i += 17 + codeLengthSum

          ;(huffmanTableSpec >> 4 === 0
            ? huffmanTablesDC
            : huffmanTablesAC)[huffmanTableSpec & 15] = buildHuffmanTable(
            codeLengths,
            huffmanValues,
          )
        }
        break
      }

      case 0xffdd:
        readUint16()
        resetInterval = readUint16()
        break

      case 0xffdc:
        readUint16()
        readUint16()
        break

      case 0xffda: {
        readUint16()
        const selectorsCount = data[offset++]
        const components = []
        for (let i = 0; i < selectorsCount; i++) {
          const comp = frame.components[data[offset++]]
          const tableSpec = data[offset++]
          comp.huffmanTableDC = huffmanTablesDC[tableSpec >> 4]
          comp.huffmanTableAC = huffmanTablesAC[tableSpec & 15]
          components.push(comp)
        }
        const spectralStart = data[offset++]
        const spectralEnd = data[offset++]
        const successiveApproximation = data[offset++]
        const processed = decodeScan(
          data,
          offset,
          frame,
          components,
          resetInterval,
          spectralStart,
          spectralEnd,
          successiveApproximation >> 4,
          successiveApproximation & 15,
          opts,
        )
        offset += processed
        break
      }

      case 0xffff:
        if (data[offset] !== 0xff) {
          offset--
        }
        break
      default:
        if (
          data[offset - 3] === 0xff &&
          data[offset - 2] >= 0xc0 &&
          data[offset - 2] <= 0xfe
        ) {
          offset -= 3
          break
        } else if (fileMarker === 0xe0 || fileMarker === 0xe1) {
          if (malformedDataOffset !== -1) {
            throw new Error(
              `first unknown JPEG marker at offset ${malformedDataOffset.toString(16)}, second unknown JPEG marker ${fileMarker.toString(16)} at offset ${(offset - 1).toString(16)}`,
            )
          }
          malformedDataOffset = offset - 1
          const nextOffset = readUint16()
          if (data[offset + nextOffset - 2] === 0xff) {
            offset += nextOffset - 2
            break
          }
        }
        throw new Error("unknown JPEG marker " + fileMarker.toString(16))
    }
    fileMarker = readUint16()
  }

  if (frames.length !== 1) throw new Error("only single frame JPEGs supported")

  for (let fi = 0; fi < frames.length; fi++) {
    const cp = frames[fi].components
    for (const cpk in cp) {
      cp[cpk].quantizationTable = quantizationTables[cp[cpk].quantizationIdx]
      delete cp[cpk].quantizationIdx
    }
  }

  const width = frame.samplesPerLine
  const height = frame.scanLines
  const decodedComponents = []
  for (let ci = 0; ci < frame.componentsOrder.length; ci++) {
    const cObj = frame.components[frame.componentsOrder[ci]]
    decodedComponents.push({
      lines: buildComponentData(frame, cObj),
      scaleX: cObj.h / frame.maxH,
      scaleY: cObj.v / frame.maxV,
    })
  }

  // Convert to RGBA
  const outData = Buffer.alloc(width * height * 4)
  let colorTransform = false
  if (decodedComponents.length === 3) {
    colorTransform = true
  } else if (decodedComponents.length === 4) {
    colorTransform = Boolean(adobe && adobe.transformCode !== 0)
  }

  let kIdx = 0
  if (decodedComponents.length === 1) {
    const c0 = decodedComponents[0]
    for (let y = 0; y < height; y++) {
      const line0 = c0.lines[(y * c0.scaleY) | 0]
      for (let x = 0; x < width; x++) {
        const Y = line0[(x * c0.scaleX) | 0]
        outData[kIdx++] = Y
        outData[kIdx++] = Y
        outData[kIdx++] = Y
        outData[kIdx++] = 255
      }
    }
  } else if (decodedComponents.length === 3) {
    const cY = decodedComponents[0]
    const cCb = decodedComponents[1]
    const cCr = decodedComponents[2]
    for (let y = 0; y < height; y++) {
      const lineY = cY.lines[(y * cY.scaleY) | 0]
      const lineCb = cCb.lines[(y * cCb.scaleY) | 0]
      const lineCr = cCr.lines[(y * cCr.scaleY) | 0]
      for (let x = 0; x < width; x++) {
        const YVal = lineY[(x * cY.scaleX) | 0]
        const CbVal = lineCb[(x * cCb.scaleX) | 0]
        const CrVal = lineCr[(x * cCr.scaleX) | 0]

        const R = clampTo8bit(YVal + 1.402 * (CrVal - 128))
        const G = clampTo8bit(
          YVal - 0.3441363 * (CbVal - 128) - 0.71413636 * (CrVal - 128),
        )
        const B = clampTo8bit(YVal + 1.772 * (CbVal - 128))

        outData[kIdx++] = R
        outData[kIdx++] = G
        outData[kIdx++] = B
        outData[kIdx++] = 255
      }
    }
  } else if (decodedComponents.length === 4) {
    const c1 = decodedComponents[0]
    const c2 = decodedComponents[1]
    const c3 = decodedComponents[2]
    const c4 = decodedComponents[3]
    for (let y = 0; y < height; y++) {
      const l1 = c1.lines[(y * c1.scaleY) | 0]
      const l2 = c2.lines[(y * c2.scaleY) | 0]
      const l3 = c3.lines[(y * c3.scaleY) | 0]
      const l4 = c4.lines[(y * c4.scaleY) | 0]
      for (let x = 0; x < width; x++) {
        const C = l1[(x * c1.scaleX) | 0]
        const M = l2[(x * c2.scaleX) | 0]
        const Y_ = l3[(x * c3.scaleX) | 0]
        const K = l4[(x * c4.scaleX) | 0]

        let rVal, gVal, bVal
        if (colorTransform) {
          const y_ = C
          const cb = M
          const cr = Y_
          const r_ = clampTo8bit(y_ + 1.402 * (cr - 128))
          const g_ = clampTo8bit(
            y_ - 0.3441363 * (cb - 128) - 0.71413636 * (cr - 128),
          )
          const b_ = clampTo8bit(y_ + 1.772 * (cb - 128))
          rVal = clampTo8bit((r_ * K) / 255)
          gVal = clampTo8bit((g_ * K) / 255)
          bVal = clampTo8bit((b_ * K) / 255)
        } else {
          rVal = clampTo8bit((C * K) / 255)
          gVal = clampTo8bit((M * K) / 255)
          bVal = clampTo8bit((Y_ * K) / 255)
        }
        outData[kIdx++] = rVal
        outData[kIdx++] = gVal
        outData[kIdx++] = bVal
        outData[kIdx++] = 255
      }
    }
  }

  return {
    width: width,
    height: height,
    data: outData,
  }
}
