import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld } from '@gltf-transform/functions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const document = await io.read(process.argv[2]);
await document.transform(weld(), dedup(), prune());
await io.write(process.argv[3], document);
