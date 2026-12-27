/**
 * @file The plain text of a page's file, front matter included, for reading or fixing what the editor does not show.
 */

/**
 * Renders the text box.
 * @param props - The component props.
 * @param props.text - The file's text.
 * @param props.onChange - Called with the whole text after every edit.
 * @returns The text box.
 */
export const SourceView = ({
  text,
  onChange,
}: {
  text: string;
  onChange: (text: string) => void;
}) => (
  <textarea
    aria-label="Markdown source"
    value={text}
    onChange={(event) => onChange(event.target.value)}
    spellCheck={false}
    autoCapitalize="off"
    className="mx-auto min-h-0 w-full max-w-(--content-max) flex-1 resize-none bg-transparent p-4 font-mono text-base leading-relaxed outline-none lg:px-6 lg:py-12"
  />
);
