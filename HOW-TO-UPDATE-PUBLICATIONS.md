# How to update your publication list

The Publications tab is built automatically from **publications.bib**.
You never need to edit index.html for publications.

## Add new publications (about a minute)

1. On your Google Scholar profile, tick the box next to the new item(s).
2. Click **Export**, then **BibTeX**.
3. Copy the text and paste it at the top of `publications.bib`, below the comment lines.
4. Commit and push to GitHub. The site updates within a minute or two.

You can also paste your *whole* Scholar export over the old entries. Duplicates are
removed automatically: when a preprint and its published version have the same title,
only the published version is shown. If you do this, you will lose any `url={...}`
lines you added by hand, so pasting only the new items is usually better.

## Optional extras inside an entry

- `url={https://...}` sets the link on the title. Without it, the site uses the `doi`
  field, then an arXiv number, then falls back to a Google Scholar search.
- `sitetype={report}` forces the category if it is sorted wrongly.
  Options: article, preprint, report, thesis, talk, software.

Example:

```bibtex
@article{adjei2027example,
  title={An example paper},
  author={Adjei, Kwaku Peprah and O'Hara, Robert B},
  journal={Methods in Ecology and Evolution},
  year={2027},
  url={https://doi.org/10.xxxx/xxxxx}
}
```

## Hide an entry

Add the start of its title as a new line in `publications-hide.txt`. Use this for
wrong Scholar entries, or for a preprint whose published version has a different title.

## Testing on your own computer

The page loads publications.bib with `fetch`, which does not work when you open
index.html straight from your disk. In the site folder run `python -m http.server`
and visit http://localhost:8000.
