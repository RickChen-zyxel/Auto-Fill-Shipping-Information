# Auto Fill Shipping Information

A Tampermonkey user script for the **Zyxel Marketplace – TradeUp Program (Shipping Information)** page that lets you **auto-fill the form with reusable templates**, edit/save them on the fly, and switch between multiple templates via a floating UI.

## Supported Page
- `https://beta.marketplace.zyxel.com/TradeUpProgram/Shipping`

## Features
- **Multiple templates**: Create, edit, delete, reset to defaults.
- **Compact dock**: Template selector + Fill, with Edit / New / Delete / Reset under Manage.
- **Auto-fill**: One click to populate all fields; emits `input/change` events for validation.
- **Persistent storage**: Templates saved with `GM_setValue` / `GM_getValue`.
- **Optional debug log**: Toggle verbose logs for easier troubleshooting.

## How it Works
- On the Shipping page, the script injects a compact **Auto Fill** bar at the top of the shipping form card.
- Choose a template to populate the form immediately, or click **Fill** to apply it again.
- **Manage** opens Edit / New / Delete / Reset.
- **Edit** opens a modal to update template name and field values.
- **New** creates a blank template and opens the editor.
- **Delete** removes the current template (at least one template must remain).
- **Reset All** restores the built-in default templates.
- Closing the dock leaves an **Auto Fill** button to reopen it.

## Installation
1. Install a userscript manager like **[Tampermonkey](https://www.tampermonkey.net/)**.
2. Install the script:
   - **[Shipping Information Auto Fill](https://update.greasyfork.org/scripts/546487/Shipping%20Information%20Auto%20Fill.user.js)**
3. Visit the supported page and use the Auto Fill bar above the shipping form.

## Usage
1. Pick a template from the dropdown to fill the form.
2. Click **Fill** to apply the current template again.
3. Click **Manage** to Edit, New, Delete, or Reset All.
4. Close the dock with **✕**; reopen it with the **Auto Fill** button.

## Default Templates (Built-in)
- **USA user 1** – Example US address for testing.
- **Error template** – Intentionally invalid values (useful for validation/error UI tests).
- **empty template** – All fields blank (start from scratch).

## Field Mapping
The script targets the following element IDs on the page:

| Form Field        | Element ID  |
|-------------------|-------------|
| First Name        | `firstName` |
| Last Name         | `lastName`  |
| Company/House     | `company`   |
| Phone             | `phone`     |
| Street Address 1  | `street1`   |
| Street Address 2  | `street2`   |
| City              | `city`      |
| State/Province    | `state` (select) |
| Zip/Postal Code   | `zip`       |

> **Note:** For the **State/Province** select, the script matches the **option text** against the template’s `state` value and dispatches a `change` event.

## Configuration
- **Debug Mode**
  - In the script header: `var debug = 1;` (enable) or `0` (disable).
  - Logs template selection, fill actions, and missing fields.

- **Storage**
  - Uses `GM_setValue('templates', ...)` and `GM_getValue('templates', ...)`.
  - Current selection persisted as `currentTemplate`.
  - Default selection is `USA user 1`. Invalid or outdated values such as `template1` are repaired automatically.

## Permissions
- `@grant GM_setValue`
- `@grant GM_getValue`

## Compatibility
- Browser with Tampermonkey.
- Page structure must expose the above element IDs; if the site changes, update mappings.

## Links
- **Download URL:** `https://update.greasyfork.org/scripts/546487/Shipping%20Information%20Auto%20Fill.user.js`  
- **Update URL:** `https://update.greasyfork.org/scripts/546487/Shipping%20Information%20Auto%20Fill.meta.js`

## Metadata
- **Name:** Auto Fill Shipping Information  
- **Version:** 1.7  
- **License:** MIT  
- **Author:** Rick.Chen

