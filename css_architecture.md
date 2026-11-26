# ArchiteX CSS Styling Architecture

This document breaks down the CSS architecture applied to the ArchiteX frontend, explaining the design system, layout structure, and individual styling rules.

---

## 1. The Design Plan: A Premium Dark Aesthetic

The design is built on a custom **modern dark theme** inspired by developers' tools like VS Code and Linear. 

### Key Design Pillars:
*   **High Contrast & Hierarchy**: Dark backgrounds are layered with varying levels of brightness (`--bg-primary` for the canvas, `--bg-secondary` for the sidebars/header, `--bg-tertiary` for active cards) to establish spatial depth.
*   **Vibrant Accents**: A core indigo brand color (`#6366f1`) and high-tech gradients highlight active states and UI accents.
*   **Clean Typography**: Google's "Outfit" font is used for clean, modern headings and interfaces, alongside "JetBrains Mono" for technical metadata.

---

## 2. Style Tokens (CSS Variables)
Defined in `:root` inside [index.css](file:///c:/Users/Charu%20Goyal/Desktop/ArchiteX/ArchiteX/frontend/src/index.css), these variables act as a single source of truth for styles.

| Variable Name | Value | Purpose |
| :--- | :--- | :--- |
| `--bg-primary` | `#0b0c10` | The deepest background level (used for the canvas). |
| `--bg-secondary` | `#12131a` | Medium background level (used for Sidebar and Header panels). |
| `--bg-tertiary` | `#1a1c24` | Elevated background level (used for node cards, inputs). |
| `--text-primary` | `#f3f4f6` | High-visibility text color. |
| `--text-secondary`| `#9ca3af` | Secondary descriptive text. |
| `--accent` | `#6366f1` | Brand Indigo, used for active highlights, focus, and core links. |
| `--border-color` | `#222530` | Subtle container lines. |

---

## 3. Structural Layout Grid
The layout divides the screen into a top bar and a split content area using a modern viewport flexbox configuration:

```
+----------------------------------------------------------------+
|                        .app-header                             |
+-------------------------------+--------------------------------+
|                               |                                |
|                               |                                |
|          .sidebar             |       .canvas-container        |
|                               |                                |
|                               |                                |
+-------------------------------+--------------------------------+
```

### Layout Mechanics:
*   **`.app-container`**: Uses `display: flex` and `flex-direction: column` spanning `100vh` and `100vw`. `overflow: hidden` prevents browser scrollbars.
*   **`.main-content`**: A child flex container that automatically stretches to fill the remaining vertical height (`calc(100vh - 64px)`).
*   **`.sidebar`**: Has a fixed width of `320px`. The inner content uses `overflow-y: auto` to allow independent scrolling when there are many components.

---

## 4. Component-by-Component Style Breakdown

All component-specific styles reside in [App.css](file:///c:/Users/Charu%20Goyal/Desktop/ArchiteX/ArchiteX/frontend/src/App.css):

### A. The Header (`.app-header`)
*   **Flex Alignment**: Items are spaced horizontally using `justify-content: space-between`.
*   **Glassmorphism Gradient**: The logo (`.logo-icon`) utilizes a modern gradient:
    ```css
    background: linear-gradient(135deg, var(--accent) 0%, #a855f7 100%);
    box-shadow: 0 0 15px rgba(99, 102, 241, 0.4);
    ```
*   **Status Dot Indicator**: Uses a pulse glow effect with shadow values (`box-shadow: 0 0 8px var(--success)`) to make the interface feel alive.

### B. Search Input (`.sidebar-search`)
*   **Relative Positioning**: We wrap the search bar in `.search-input-wrapper` so the search icon can be placed absolute inside it without overlapping the text field.
*   **Focus Transitions**: Adding a subtle glow and border shift during user interaction:
    ```css
    transition: all 0.2s ease;
    border-color: var(--accent);
    box-shadow: 0 0 0 2px var(--accent-light);
    ```

### C. Node Palette Items (`.node-palette-item`)
These represent the draggable cards inside the sidebar:
*   **Grab Cursor**: Employs `cursor: grab` and `cursor: grabbing` on active clicks to visually suggest drag-and-drop capability.
*   **Hover Elevation**: On hover, the card slightly shifts upward using `transform: translateY(-1px)`, darkens its background, increases shadow, and highlights the component's icon wrapper.

### D. Canvas Area (`.canvas-container`)
*   **Watermark**: Features a centered placeholder container (`.placeholder-view`) with a modern pulse animation (`animation: pulse 2s infinite ease-in-out`) that guides users to drag components here.
