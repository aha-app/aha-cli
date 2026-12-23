// Keep continuation lines under the description, including when help is piped.
export function formatHelpRows(
  rows: [string, string][],
  labelWidth = Math.max(...rows.map(([label]) => label.length)),
  columns = process.stdout.columns || 80
) {
  const indent = ' '.repeat(labelWidth + 4);
  return rows
    .map(([label, description]) => {
      const lines: string[] = [];
      let line = '';
      for (const word of description.split(/\s+/)) {
        if (line && indent.length + line.length + 1 + word.length > columns) {
          lines.push(line);
          line = '';
        }
        line = line ? `${line} ${word}` : word;
      }
      lines.push(line);
      return `  ${label.padEnd(labelWidth)}  ${lines.join('\n' + indent)}`;
    })
    .join('\n');
}
