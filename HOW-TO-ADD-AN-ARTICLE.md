# Adding an article

1. Copy `assets/articles/_template.md` to `assets/articles/my-title.md` and write in it.
   Leave one empty line between paragraphs, headings, lists and tables.
2. In `assets/data/articles.json`, add (or edit) an entry:

       {"slug": "my-title", "topic": "Buying guides", "title": "My title",
        "summary": "One sentence.", "date": "2027-01-15", "minutes": 5,
        "image": "assets/img/katalog/labtron-benchtop.png"}

   `slug` must match the file name. Remove `"soon": true` to publish.
