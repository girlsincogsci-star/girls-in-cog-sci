# Girls in Cog Sci — Website

A clean, static HTML/CSS/JS website for **Girls in Cog Sci**, themed around butterflies and the brain with your brand palette (`#efdff9` lavender, `#e9fff1` light green, `#780abd` purple accent).

## Pages Included
- `index.html` — Home page with hero brand wordmark, butterfly-brain artwork, Cognitive Science pillars, What We Do preview, and Featured Opportunities.
- `about.html` — About page covering your story, what you do, qualitative impact & member reflection placeholders (no impact stats), and an editable team section.
- `resources.html` — Interactive Resources & Opportunities board with live search and category filters.

## How to Edit Your Content

### 1. Adding or Editing Opportunities (Resources Page & Home Preview)
Open `js/opportunities.js` and edit the `window.GICS_OPPORTUNITIES` array. Each entry looks like:

```js
{
  title: "Summer Cognitive Neuroscience Research Program",
  organization: "University Mind & Brain Lab",
  category: "Research", // "Research" | "Internships" | "Scholarships" | "Programs & Events" | "Learning & Guides"
  deadline: "March 15, 2027",
  location: "Remote",
  description: "Short summary of the opportunity.",
  link: "https://example.org/apply",
  tags: ["Undergraduate", "Paid", "Neuroscience"],
  featured: true, // Set true on up to 3 items to feature them on the Home page
}
```

### 2. Editing Placeholders on Home & About Pages
Search for `[Placeholder]` across `index.html`, `about.html`, and `resources.html` to quickly find every placeholder paragraph, quote, and social link ready for your own copy. You can also delete the small `<span class="placeholder-tag">Edit</span>` badges once you've updated each section.

### 3. Previewing Locally
Run any simple static server from this folder:
```bash
python3 -m http.server 8080
```
Then open `http://localhost:8080` in your browser.
