import { indentText, prefixText } from "./text-layout.js";

export function presentNumberedList(heading, items) {
  let sections = items.map((item, index) => {
    let section = prefixText(`${index + 1}) `, presentItem(item));
    return `\n${indentText(section, 2)}\n`;
  });

  return `\n${heading}:\n\n${sections.join('')}`;
}

function presentItem({ title, details }) {
  return details ? `${title}\n\n${details}` : title;
}
