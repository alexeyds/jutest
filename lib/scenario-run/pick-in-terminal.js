import { on } from "events";
import { emitKeypressEvents } from "readline";

let DEFAULT_COLUMNS = 80;
let DEFAULT_ROWS = 24;
let HIDE_CURSOR = '\x1b[?25l';
let SHOW_CURSOR = '\x1b[?25h';
let CLEAR_BELOW = '\x1b[J';
let PRINTABLE_CHARACTER = /^\P{C}$/u;

export async function pickInTerminal(picker, { output, input=process.stdin, terminal=process.stderr }) {
  let eraseText = '';

  let draw = () => {
    let columns = terminal.columns || DEFAULT_COLUMNS;
    let rows = terminal.rows || DEFAULT_ROWS;
    let text = picker.present({ columns, rows, output });

    output.write(eraseText + text);
    eraseText = `\r\x1b[${text.split('\n').length - 1}A${CLEAR_BELOW}`;
  };

  emitKeypressEvents(input);
  input.setRawMode(true);
  input.resume();
  output.write(HIDE_CURSOR);

  try {
    draw();

    for await (let [, key] of on(input, 'keypress', { close: ['end'] })) {
      if (isQuitKey(key)) {
        return null;
      } else if (key.name === 'return' && picker.selectedScenario) {
        return picker.selectedScenario;
      }

      processKey(picker, key);
      draw();
    }

    return null;
  } finally {
    output.write(eraseText + SHOW_CURSOR);
    input.setRawMode(false);
    input.pause();
  }
}

function isQuitKey({ name, ctrl }) {
  return name === 'escape' || (ctrl && ['c', 'd'].includes(name));
}

function processKey(picker, { name, sequence, ctrl, meta }) {
  if (name === 'up') {
    picker.selectPrevious();
  } else if (name === 'down') {
    picker.selectNext();
  } else if (name === 'backspace') {
    picker.removeFromFilter();
  } else if (!ctrl && !meta && PRINTABLE_CHARACTER.test(sequence)) {
    picker.addToFilter(sequence);
  }
}
