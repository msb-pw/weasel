import { describe, expect, it } from 'vitest';
import type { DiagramData } from '@weasel-js/diagram';
import type { DiagramDocument } from '../document';
import { asGraph } from '../testing/asGraph';
import { DIAGRAM_DRAW_XML } from './format';

const PLACED = [{ id: 'a', at: { x: 0, y: 0 } }, { id: 'b', at: { x: 300, y: 0 } }];
const write = (data: DiagramData) => DIAGRAM_DRAW_XML.write!({ pages: [{ kind: 'graph', id: 'p', width: 600, height: 300, data }] });
const read = async (text: string) => {
  const { document, warnings } = await DIAGRAM_DRAW_XML.read!(text);
  return { data: asGraph((document as DiagramDocument).pages[0]!).data, warnings };
};

describe('what draw-style XML lost without a word', () => {
  it('names what each kind of cell loses of a style they share, in every page', async () => {
    const style = 'startSize=20;rounded=1;';
    const cells = `<mxCell id="0"/><mxCell id="1" parent="0"/>${['a', 'b'].map((id, i) => `<mxCell id="${id}" style="${style}" vertex="1" parent="1"><mxGeometry x="${i * 90}" width="40" height="20" as="geometry"/></mxCell>
      <mxCell id="e${id}" style="${style}" edge="1" parent="1" source="a" target="b"><mxGeometry relative="1" as="geometry"/></mxCell>`).join('')}`;
    const page = `<mxGraphModel><root>${cells}</root></mxGraphModel>`;
    const lost = ['Arrowheads were drawn at the diagram\'s own size.', 'Rounded bends in connectors were drawn square.'];
    expect((await read(page)).warnings).toEqual(lost);
    expect((await read(`<mxfile><diagram id="p"><mxGraphModel><root/></mxGraphModel></diagram><diagram id="q">${page}</diagram></mxfile>`)).warnings).toEqual(lost);
  });

  it('writes a connector that names no router as the curve the diagram draws', async () => {
    expect((await read(write({ nodes: PLACED, edges: [{ from: 'a', to: 'b' }] }).text)).data.edges[0]!.router).toBe('bezier');
  });

  it('keeps a group\'s heading rows under its title', async () => {
    const { text } = write({ nodes: PLACED, edges: [], clusters: [{ id: 'g', label: 'Group', members: ['a'], rows: [{ kind: 'label', text: 'under' }] }] });
    expect((await read(text)).data.clusters![0]!.label).toBe('Group\nunder');
  });

  it('keeps the color of a label in a cell of its own, and names a gradient and a key it does not know', async () => {
    const box = (id: string, x: number, style = '') => `<mxCell id="${id}" style="${style}" vertex="1" parent="1"><mxGeometry x="${x}" width="40" height="20" as="geometry"/></mxCell>`;
    const { data, warnings } = await read(`<mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>${box('a', 0, 'gradientColor=#ff0000;madeUp=1;')}${box('b', 200)}`
      + '<mxCell id="e" edge="1" parent="1" source="a" target="b"><mxGeometry relative="1" as="geometry"/></mxCell>'
      + '<mxCell id="l" value="go" style="edgeLabel;fontColor=#ff0000;" vertex="1" parent="e"><mxGeometry relative="1" as="geometry"/></mxCell></root></mxGraphModel>');
    expect(data.edges[0]!.colors).toEqual({ label: '#ff0000' });
    expect(warnings).toEqual(['Gradients were drawn as one color.', 'Draw-style XML style keys a diagram does not hold were dropped: madeUp.']);
  });
});
