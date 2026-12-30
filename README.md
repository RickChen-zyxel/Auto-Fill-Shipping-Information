# Auto Fill Shipping Information

Tampermonkey script for the Zyxel Marketplace Trade-Up Shipping page. It fills the form from saved templates.

**Page:** `https://beta.marketplace.zyxel.com/TradeUpProgram/Shipping`

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/).
2. Add `Auto Fill Shipping Information-1.4.user.js`.
3. Open the Shipping page.

## Use

- Pick a template to fill the form, or click **Fill** to apply it again.
- **Manage** opens Edit / New / Delete / Reset All.
- **✕** hides the bar; **Auto Fill** opens it again.

## Default templates

- **USA user 1** — sample US address
- **Error template** — invalid values for error testing
- **empty template** — blank fields

Set `var debug = 1;` in the script to print fill logs.
