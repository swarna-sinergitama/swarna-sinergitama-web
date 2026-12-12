# Adding an article

Each article needs three things. Use the same short name everywhere (the "slug"),
for example `choosing-a-centrifuge`: lowercase, no spaces, use hyphens.

1. **Write it.** Copy `assets/articles/_template.md` to `assets/articles/choosing-a-centrifuge.md`
   and write in it. Leave one empty line between paragraphs, headings, lists and tables.

2. **Give it a page.** Copy the folder `articles/_article-folder-template` to
   `articles/choosing-a-centrifuge` (same name as in step 1). Do not change anything inside it.
   The article will open at `www.swarnasinergitama.com/articles/choosing-a-centrifuge/`.

3. **List it.** In `assets/data/articles.json`, add or edit an entry:

       {"slug": "choosing-a-centrifuge", "topic": "Buying guides",
        "title": "How to choose a centrifuge for your lab",
        "summary": "One sentence.", "date": "2027-01-15", "minutes": 5,
        "image": "assets/img/katalog/witeg-centrifuge-cf-10.png"}

   Remove `"soon": true` from the entry to publish it. Entries marked `"soon": true`
   show as "Coming soon" and do not need steps 1 and 2 yet.

Then upload the new files to GitHub (see the GitHub tutorial).
