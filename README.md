# MLVideo :running_woman:

MLVideo is a library that interactively and meaningfully visualizes outputs of vision models, such as pose detection. 

[Example](https://github.com/joaorulff/MLVideo/assets/7430591/447d3559-61ec-4252-bee3-3036f24ddcb3)


## Installation

A npm local package is provided under ``./package``.

## Development

To start a development server run ``npm install`` followed by ``npm run dev``. The server will start on port 4000. The static files must be under ``./playground``.

## Build

The library is compiled with TypeScript (no bundler) and outputs two module formats:

1. **CommonJS** — compiled to `dist/cjs/` (includes type declarations)
2. **ESM** — compiled to `dist/esm/`

To build both formats:

```bash
npm run build-dist
```

This runs `tsc` twice: once with [tsconfig.json](tsconfig.json) (CommonJS, with declarations) and once with [tsconfig.esm.json](tsconfig.esm.json) (ESM, no declarations). The `dist/` directory is cleared before each build.

The `package.json` `exports` field maps consumers to the correct format automatically:
- `require()` resolves to `dist/cjs/index.js`
- `import` resolves to `dist/esm/index.js`
- Type declarations resolve to `dist/cjs/index.d.ts`

## Packing

To generate a distributable `.tgz` package:

```bash
npm run build-dist
npm pack
```

`npm pack` creates a `MLVideo-1.0.0.tgz` file containing only the `dist/` directory (as specified by the `files` field in `package.json`). Move it to `./package/` to make it available as a local dependency:

```bash
mv MLVideo-1.0.0.tgz package/
```

The playground and any other consuming project can then reference it as a local dependency:

```json
"dependencies": {
    "MLVideo": "file:package/MLVideo-1.0.0.tgz"
}
```

After updating the package, run `npm install` in the consuming project to pick up the new version.

## Usage

A sample of the data is provided here: TBD

```typescript
    const mainDiv: HTMLDivElement = <HTMLDivElement>document.getElementById('div-container');
    const video: MLVideo = new MLVideo( mainDiv, './path/to/video.mp4');

    // poses variable has a set of poses per frame; Each pose is defined by a set of joints ([number, number]). We assume there will be 17 joints per skeleton, following the YOLO pose format. 
    const range: [number, number] = [5000, 6000];
    let poses: number[][][] = await fetch('./path/to/people.json');
    poses = poses.slice( range[0], range[1] );

    video.set_range_data( range, poses );
    video.play_range();
```





