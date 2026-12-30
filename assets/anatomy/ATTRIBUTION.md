# Docit 3D anatomy asset

`model.json` and `manifest.json` contain a derivative of **Écorché**, by the contributors to https://github.com/Charleeh/ecorche, licensed **Creative Commons Attribution-ShareAlike 4.0 International**.

Based on **BodyParts3D**, © The Database Center for Life Science, CC BY 4.0, and **Z-Anatomy** by Gauthier Kervyn, CC BY-SA 4.0. Full upstream credits and modifications are retained in [UPSTREAM-ATTRIBUTION.md](UPSTREAM-ATTRIBUTION.md). The licence is included in [CC-BY-SA-4.0.txt](CC-BY-SA-4.0.txt), also available at https://creativecommons.org/licenses/by-sa/4.0/.

Upstream revision: `320805e06aee51e2e6f6b22533eb2a59d43f2d4d`.
Original file: https://raw.githubusercontent.com/Charleeh/ecorche/320805e06aee51e2e6f6b22533eb2a59d43f2d4d/model/ecorche.glb
The original file's SHA-256 is recorded in `manifest.json`.

Docit modifications: mesh simplification for mobile; merging meshes into drawing batches; quantized packed vertex/index buffers encoded as base64; monochrome shading retaining source tendon and ambient-occlusion information; mappings to 32 stable training targets. These derivative mesh files remain CC BY-SA 4.0. This asset licence does not purport to change the licence of unrelated application code.

Rebuild with the pinned source above, then:

```sh
node scripts/build-anatomy.mjs /path/to/ecorche.glb
```

The build uses the `meshoptimizer` development dependency. No remote model downloads occur in the app. In-app attribution is available from **Gym → 3D / 32**.
