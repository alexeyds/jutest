export class OutputMock {
  text = '';

  write(text) {
    this.text += text;
  }

  style(_format, text) {
    return text;
  }
}
