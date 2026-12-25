export const sanitizePlainText = (value: string) =>
  value
    .replace(/<[^>]*>/g, "")
    .split("")
    .filter((character) => {
      const code = character.charCodeAt(0);
      return (
        code === 9 ||
        code === 10 ||
        code === 13 ||
        (code >= 32 && (code < 127 || code > 159))
      );
    })
    .join("");
