// Weld + quantise normals + meshopt.  Positions stay float32 (rounded to 1/32 mm so they compress well):
// position quantisation would bake scale/offset into node transforms and move every hinge and bolt pivot.
import { NodeIO, Logger } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'
import { weld, reorder, quantize } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'
import { statSync } from 'node:fs'
const [src, dst] = process.argv.slice(2)
await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
const doc = await io.read(src)
doc.setLogger(new Logger(Logger.Verbosity.ERROR))
const before = new Map(doc.getRoot().listNodes().map((n) => [n.getName(), n.getTranslation().join()]))
const round = (a, q) => { if (a) { const s = a.getArray(); for (let i = 0; i < s.length; i++) s[i] = Math.round(s[i] * q) / q } }
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) { round(p.getAttribute('POSITION'), 32768); round(p.getAttribute('TEXCOORD_0'), 4096) }
await doc.transform(weld(), reorder({ encoder: MeshoptEncoder }), quantize({ pattern: /^NORMAL$/, quantizeNormal: 10 }))
for (const n of doc.getRoot().listNodes()) if (before.get(n.getName()) !== n.getTranslation().join()) throw new Error(`pivot moved: ${n.getName()}`)
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE })
await io.write(dst, doc)
console.log(`${dst}: ${(statSync(src).size / 1e6).toFixed(1)} MB -> ${(statSync(dst).size / 1e6).toFixed(2)} MB`)
