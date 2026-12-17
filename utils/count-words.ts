/** Rough word count for markdown/MDX: strips code, link syntax, markup and HTML tags. */
export function countWords(content: string): number {
  const stripped = content
    .replace(/```[\s\S]*?```/g, "") // Remove code blocks
    .replace(/`[^`]+`/g, "") // Remove inline code
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // Convert links to text
    .replace(/[#*_~>`]/g, "") // Remove markdown syntax
    .replace(/<[^>]+>/g, "") // Remove HTML tags
    .replace(/\s+/g, " ") // Normalize whitespace
    .trim();

  if (!stripped) return 0;
  return stripped.split(/\s+/).filter((word) => word.length > 0).length;
}
