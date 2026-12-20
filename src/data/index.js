import missions from "./missions.json" with { type: "json" };
import scenes from "./scenes.json" with { type: "json" };
import chapters from "./chapters.json" with { type: "json" };
import bookIndex from "./book_index.json" with { type: "json" };

export { missions, scenes, chapters, bookIndex };
export const sourceByRef = Object.fromEntries(
  bookIndex.flatMap((book) =>
    book.chapters.map((chapter) => [
      chapter.ref,
      { ...chapter, book: book.name, author: book.author },
    ]),
  ),
);
