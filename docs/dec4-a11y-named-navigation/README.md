# Name site and in-page navigation differently

Both collections are navigation but they have different purposes. Use a visible heading for each and reference it with aria-labelledby. In the negative fixture, repeating a generic name does not help a user distinguish the two navigation collections.

Compare [the intended example](example.html) with [the incomplete example](comparison.html). Both are standalone synthetic pages; no assets are fetched and nothing is deployed. [Primary reference](https://www.w3.org/WAI/tutorials/page-structure/labels/).

Check the intended structural difference with Python 3: `python docs/dec4-a11y-named-navigation/check.py`.
