import { Mark } from '@tiptap/core';

/**
 * Custom TipTap mark for [[wiki-links]].
 * Stored in the editor as plain text but rendered with the wiki-link CSS class.
 * The backend extracts links from the HTML on save.
 */
export const WikiLink = Mark.create({
  name: 'wikiLink',

  addAttributes() {
    return {
      noteTitle: { default: null },
    };
  },

  parseHTML() {
    return [{ tag: 'a.wiki-link' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['a', { class: 'wiki-link', ...HTMLAttributes }, 0];
  },
});

/**
 * Custom TipTap mark for #hashtags.
 * Stored as plain text but rendered with the inline-tag CSS class.
 */
export const Hashtag = Mark.create({
  name: 'hashtag',

  parseHTML() {
    return [{ tag: 'a.inline-tag' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['a', { class: 'inline-tag', ...HTMLAttributes }, 0];
  },
});
