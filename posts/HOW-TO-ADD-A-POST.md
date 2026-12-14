# How to add a blog post

1. Write your post as a Markdown file in this `posts/` folder, for example `posts/my-new-post.md`.
   Do not repeat the title at the top of the file. The site adds it for you.
2. Add an entry for it at the **top** of `posts/posts.json`:

```json
{
  "slug": "my-new-post",
  "title": "My new post",
  "date": "2027-01-20",
  "tags": ["Statistics", "R"],
  "summary": "One or two sentences shown in the blog list."
}
```

   The `slug` must match the file name without `.md`. Separate entries with a comma.
   Dates are written as YEAR-MONTH-DAY. Posts are sorted by date automatically.
3. Commit and push to GitHub. The post appears at `https://peprah94.github.io/#post-my-new-post`.

Images: put them in `posts/images/` and write `![Description](posts/images/figure.png)` in your post.

Testing locally: the blog loads files with `fetch`, so opening `index.html` directly from your disk will not show posts.
In the site folder, run `python -m http.server` and visit http://localhost:8000.
