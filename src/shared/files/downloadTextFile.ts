import saveAs from "file-saver";

export const downloadTextFile = (content: string, fileName: string, mimeType: string): void => {
  // Excel reads a CSV file as UTF-8 only when it starts with a byte order mark.
  const blob = new Blob(["\uFEFF", content], { type: mimeType });
  saveAs(blob, fileName, { autoBom: false });
};
