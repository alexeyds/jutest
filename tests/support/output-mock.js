export class OutputMock {
  text = '';

  write(text) {
    this.text += text;
  }

  style(format, text) {
    return `<${format}>${text}</${format}>`;
  }
}
