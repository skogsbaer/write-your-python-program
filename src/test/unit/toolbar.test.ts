import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';

const repoRoot = path.join(__dirname, '..', '..', '..');
const indexHtml = path.join(repoRoot, 'src', 'programflow-visualization', 'web', 'index.html');

type Control = { id: string; hideable: boolean };

/** The buttons and inputs of the floating toolbar, in document order. */
function toolbarControls(): Control[] {
  const html = fs.readFileSync(indexHtml, 'utf-8');
  const toolbar = /<div class="elk-controls"[^>]*>([\s\S]*?)<\/div>/.exec(html);
  if (!toolbar) {
    throw new Error('index.html has no .elk-controls toolbar');
  }
  const controls: Control[] = [];
  const tagPattern = /<(?:button|input)\b[^>]*>/g;
  let match: RegExpExecArray | null;
  while ((match = tagPattern.exec(toolbar[1])) !== null) {
    const tag = match[0];
    const id = /\bid="([^"]*)"/.exec(tag);
    controls.push({
      id: id ? id[1] : '',
      // Attribute values are blanked first, so a title that mentions "hidden" does not count.
      hideable: /\shidden\b/.test(tag.replace(/"[^"]*"/g, '""')),
    });
  }
  return controls;
}

suite('webview toolbar', () => {
  // The toolbar is anchored on the right, so hiding a control moves everything to its
  // left under the pointer that has just clicked it. The second click of a double-click
  // on "Expand all" used to land on "Object IDs" that way.
  test('no always-visible control sits to the left of one that can be hidden', () => {
    const controls = toolbarControls();
    const lastHideable = controls.map((control) => control.hideable).lastIndexOf(true);
    assert.notStrictEqual(lastHideable, -1, 'expected a hideable control such as "Expand all"');
    assert.ok(controls.length > lastHideable + 1, 'expected controls that are always visible');

    const movedByHiding = controls
      .slice(0, lastHideable)
      .filter((control) => !control.hideable)
      .map((control) => control.id);
    assert.deepStrictEqual(movedByHiding, []);
  });
});
