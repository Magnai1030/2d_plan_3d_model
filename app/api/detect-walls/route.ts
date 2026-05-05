import { NextRequest } from 'next/server';
import * as potraceLib from 'potrace';

export const runtime = 'nodejs';

// potrace is CommonJS; the named exports live on the module object directly
const potrace = potraceLib as unknown as {
  trace: (
    file: Buffer,
    options: Record<string, unknown>,
    cb: (err: Error | null, svg: string) => void,
  ) => void;
};

export async function POST(req: NextRequest) {
  try {
    const { imageBase64 } = await req.json() as { imageBase64: string };

    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
    const buf = Buffer.from(base64Data, 'base64');

    const svg = await new Promise<string>((resolve, reject) => {
      potrace.trace(buf, {
        threshold: 180,
        turdSize: 40,
        alphaMax: 0,
        optCurve: false,
      }, (err, svg) => {
        if (err) reject(err);
        else resolve(svg);
      });
    });

    // Parse viewBox from SVG to give client the coordinate dimensions
    const viewBoxMatch = svg.match(/viewBox="([^"]+)"/);
    const viewBoxParts = viewBoxMatch?.[1].split(/[\s,]+/).map(Number) ?? [0, 0, 0, 0];
    const svgWidth  = viewBoxParts[2];
    const svgHeight = viewBoxParts[3];

    return Response.json({ svg, svgWidth, svgHeight });
  } catch (err) {
    console.error('[detect-walls]', err);
    return Response.json({ error: String(err) }, { status: 500 });
  }
}
