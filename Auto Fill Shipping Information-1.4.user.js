// ==UserScript==
// @name         Auto Fill Shipping Information
// @namespace    http://tampermonkey.net/
// @version      1.7
// @description  Auto fill form fields on Zyxel Marketplace TradeUp Program Shipping Information page with multiple templates
// @author       Rick.Chen
// @match        https://beta.marketplace.zyxel.com/TradeUpProgram/Shipping
// @grant        GM_setValue
// @grant        GM_getValue
// @license MIT
// @downloadURL https://update.greasyfork.org/scripts/546487/Shipping%20Information%20Auto%20Fill.user.js
// @updateURL https://update.greasyfork.org/scripts/546487/Shipping%20Information%20Auto%20Fill.meta.js
// ==/UserScript==

/*
Changelog:

v1.0  - Auto fill in one template
v1.1  - Add debug function, only show console log/error when debug=1.
v1.2  - Add GUI icon
v1.3  - Add a Reset button to fix temporary storage bug
v1.4  - Add New/Delete button, user can add/delete template
v1.5  - Fix default currentTemplate key, recover invalid storage, and keep the panel visible if auto-fill data is missing
v1.6  - Compact dock UI: select-to-fill, manage menu, and placement away from the page header
v1.7  - Move Auto Fill into the shipping form card so it no longer covers Back / Confirm Order
*/

(function() {
    'use strict';

    // Set debug mode. 1: enable, 0: disable
    var debug = 1;

    // Default templates
    var defaultTemplates = {
        'USA user 1': {
            name: 'USA user 1',
            data: {
                firstName: 'SVD',
                lastName: 'TEST',
                company: 'ZYXEL',
                phone: '123',
                street1: 'North Miller Street',
                street2: '130',
                city: 'Anaheim',
                state: 'California',
                zip: '92806'
            }
        },
        'Error template': {
            name: 'Error Message',
            data: {
                firstName: 'Rick',
                lastName: 'Error',
                company: '',
                phone: '123',
                street1: '123',
                street2: 'Apt 4B',
                city: 'Los Angeles',
                state: 'California',
                zip: '00000'
            }
        },
        'empty template': {
            name: 'empty template',
            data: {
                firstName: '',
                lastName: '',
                company: '',
                phone: '',
                street1: '',
                street2: '',
                city: '',
                state: '',
                zip: ''
            }
        }
    };

    var DEFAULT_TEMPLATE_KEY = 'USA user 1';

    function cloneDefaultTemplates() {
        return JSON.parse(JSON.stringify(defaultTemplates));
    }

    function isValidTemplate(template) {
        return !!(template && typeof template === 'object' && template.data && typeof template.data === 'object');
    }

    function normalizeTemplates(stored) {
        if (!stored || typeof stored !== 'object' || Array.isArray(stored)) {
            return cloneDefaultTemplates();
        }

        var validTemplates = {};
        Object.keys(stored).forEach(function(templateKey) {
            var template = stored[templateKey];
            if (!isValidTemplate(template)) {
                return;
            }
            validTemplates[templateKey] = {
                name: template.name || templateKey,
                data: template.data
            };
        });

        if (Object.keys(validTemplates).length === 0) {
            return cloneDefaultTemplates();
        }

        return validTemplates;
    }

    function resolveCurrentTemplate(storedKey, templateMap) {
        if (storedKey && templateMap[storedKey]) {
            return storedKey;
        }
        if (templateMap[DEFAULT_TEMPLATE_KEY]) {
            return DEFAULT_TEMPLATE_KEY;
        }
        return Object.keys(templateMap)[0];
    }

    function getCurrentTemplate() {
        if (!templates[currentTemplate]) {
            currentTemplate = resolveCurrentTemplate(currentTemplate, templates);
            GM_setValue('currentTemplate', currentTemplate);
        }
        return templates[currentTemplate];
    }

    function fillWithCurrentTemplate() {
        var template = getCurrentTemplate();
        if (!template) {
            if (debug) console.warn('Current template not found:', currentTemplate);
            return;
        }
        autoFillForm(template.data);
    }

    // Load templates from storage or use defaults
    var templates = normalizeTemplates(GM_getValue('templates', defaultTemplates));
    var currentTemplate = resolveCurrentTemplate(GM_getValue('currentTemplate', DEFAULT_TEMPLATE_KEY), templates);
    GM_setValue('templates', templates);
    GM_setValue('currentTemplate', currentTemplate);

    /**
     * Save templates to storage
     */
    function saveTemplates() {
        GM_setValue('templates', templates);
    }

    function escapeHtml(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function injectAutoFillStyles() {
        if (document.getElementById('af-styles')) {
            return;
        }

        var style = document.createElement('style');
        style.id = 'af-styles';
        style.textContent = `
            #template-selector,
            #template-floating-button,
            #template-editor-overlay {
                font-family: "Open Sans", "Segoe UI", sans-serif;
                box-sizing: border-box;
            }
            #template-selector *,
            #template-editor-overlay * {
                box-sizing: border-box;
            }
            #af-mount {
                margin: 0 0 16px 0;
            }
            #af-mount.af-fallback {
                max-width: 720px;
                margin: 80px auto 16px;
                padding: 0 16px;
            }
            #template-selector {
                position: relative;
                width: 100%;
                background: #ffffff;
                border: 1px solid #d5dee8;
                border-radius: 14px;
                box-shadow: 0 8px 20px rgba(18, 52, 77, 0.08);
                overflow: hidden;
            }
            #template-selector .af-bar {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 10px;
            }
            #template-selector .af-controls {
                display: flex;
                align-items: center;
                gap: 8px;
                flex: 1;
                min-width: 0;
            }
            #template-selector .af-brand {
                color: #0f8f8a;
                font-size: 11px;
                font-weight: 700;
                letter-spacing: 0.04em;
                text-transform: uppercase;
                white-space: nowrap;
            }
            #template-select {
                flex: 1;
                min-width: 0;
                height: 34px;
                border: 1px solid #d5dee8;
                border-radius: 8px;
                padding: 0 8px;
                background: #f7fafb;
                color: #1f2a37;
                font-size: 13px;
            }
            #template-selector .af-fill,
            #template-editor-overlay .af-save {
                height: 34px;
                padding: 0 12px;
                border: 0;
                border-radius: 8px;
                background: #0f8f8a;
                color: #ffffff;
                font-size: 13px;
                font-weight: 700;
                cursor: pointer;
            }
            #template-selector .af-fill:hover,
            #template-editor-overlay .af-save:hover,
            #template-floating-button:hover {
                background: #0c7773;
            }
            #template-selector .af-icon-btn,
            #template-editor-overlay .af-cancel {
                height: 34px;
                min-width: 34px;
                padding: 0 10px;
                border: 1px solid #d5dee8;
                border-radius: 8px;
                background: #ffffff;
                color: #3d4c5c;
                font-size: 13px;
                cursor: pointer;
            }
            #template-selector .af-manage {
                display: none;
                grid-template-columns: 1fr 1fr;
                gap: 8px;
                padding: 0 10px 10px;
            }
            #template-selector.af-manage-open .af-manage {
                display: grid;
            }
            #template-selector .af-manage button {
                height: 32px;
                border: 1px solid #d5dee8;
                border-radius: 8px;
                background: #f7fafb;
                color: #1f2a37;
                font-size: 12px;
                cursor: pointer;
            }
            #template-selector .af-manage .af-danger {
                color: #b42318;
                border-color: #f0c7c3;
                background: #fff7f6;
            }
            #template-floating-button {
                position: relative;
                height: 40px;
                padding: 0 16px;
                border: 0;
                border-radius: 999px;
                background: #0f8f8a;
                color: #ffffff;
                font-size: 13px;
                font-weight: 700;
                box-shadow: 0 8px 20px rgba(15, 143, 138, 0.28);
                cursor: pointer;
            }
            @media (max-width: 640px) {
                #template-selector .af-bar {
                    flex-wrap: wrap;
                }
                #template-selector .af-controls {
                    width: 100%;
                }
            }
            #template-editor-overlay {
                position: fixed;
                inset: 0;
                z-index: 10001;
                display: flex;
                align-items: center;
                justify-content: center;
                background: rgba(18, 36, 51, 0.42);
            }
            #template-editor-overlay .af-modal {
                width: min(460px, calc(100vw - 32px));
                max-height: 80vh;
                overflow-y: auto;
                background: #ffffff;
                border-radius: 14px;
                padding: 20px;
                box-shadow: 0 16px 40px rgba(18, 52, 77, 0.2);
            }
            #template-editor-overlay h3 {
                margin: 0 0 16px 0;
                color: #163246;
                font-size: 18px;
            }
            #template-editor-overlay .af-grid {
                display: grid;
                gap: 10px;
            }
            #template-editor-overlay label {
                display: block;
                margin-bottom: 5px;
                color: #3d4c5c;
                font-size: 12px;
                font-weight: 700;
            }
            #template-editor-overlay input {
                width: 100%;
                height: 36px;
                padding: 0 10px;
                border: 1px solid #d5dee8;
                border-radius: 8px;
                background: #f7fafb;
                color: #1f2a37;
            }
            #template-editor-overlay .af-actions {
                display: flex;
                gap: 8px;
                margin-top: 16px;
            }
        `;
        document.head.appendChild(style);
    }

    function refreshTemplateSelector() {
        var existingSelector = document.getElementById('template-selector');
        var keepManageOpen = !!(existingSelector && existingSelector.classList.contains('af-manage-open'));
        createTemplateSelector(keepManageOpen);
    }

    function getAutoFillMount() {
        var existingMount = document.getElementById('af-mount');
        if (existingMount) {
            return existingMount;
        }

        var mount = document.createElement('div');
        mount.id = 'af-mount';

        var cardBlock = document.querySelector('.card.theme-card .card-block') || document.querySelector('.card-block');
        var form = document.getElementById('tradeShippingForm');
        var firstNameField = document.getElementById('firstName');

        if (cardBlock) {
            cardBlock.insertBefore(mount, cardBlock.firstChild);
        } else if (form && form.parentNode) {
            form.parentNode.insertBefore(mount, form);
        } else if (firstNameField && firstNameField.form && firstNameField.form.parentNode) {
            firstNameField.form.parentNode.insertBefore(mount, firstNameField.form);
        } else {
            mount.classList.add('af-fallback');
            document.body.appendChild(mount);
        }

        return mount;
    }

    /**
     * Create template selector UI
     */
    function createTemplateSelector(keepManageOpen) {
        injectAutoFillStyles();

        var existingSelector = document.getElementById('template-selector');
        if (existingSelector) {
            existingSelector.remove();
        }
        var existingFloatingButton = document.getElementById('template-floating-button');
        if (existingFloatingButton) {
            existingFloatingButton.remove();
        }

        var container = document.createElement('div');
        container.id = 'template-selector';
        if (keepManageOpen) {
            container.classList.add('af-manage-open');
        }

        var bar = document.createElement('div');
        bar.className = 'af-bar';

        var brand = document.createElement('span');
        brand.className = 'af-brand';
        brand.textContent = 'Auto Fill';
        bar.appendChild(brand);

        var controls = document.createElement('div');
        controls.className = 'af-controls';

        var select = document.createElement('select');
        select.id = 'template-select';
        select.title = 'Select a shipping template';

        Object.keys(templates).forEach(function(templateKey) {
            var template = templates[templateKey];
            if (!isValidTemplate(template)) {
                return;
            }
            var option = document.createElement('option');
            option.value = templateKey;
            option.textContent = template.name || templateKey;
            if (templateKey === currentTemplate) {
                option.selected = true;
            }
            select.appendChild(option);
        });

        select.addEventListener('change', function() {
            currentTemplate = this.value;
            GM_setValue('currentTemplate', currentTemplate);
            fillWithCurrentTemplate();
            if (debug) console.log('Selected template:', currentTemplate);
        });
        controls.appendChild(select);

        var fillButton = document.createElement('button');
        fillButton.type = 'button';
        fillButton.className = 'af-fill';
        fillButton.textContent = 'Fill';
        fillButton.addEventListener('click', function() {
            fillWithCurrentTemplate();
        });
        controls.appendChild(fillButton);

        var manageButton = document.createElement('button');
        manageButton.type = 'button';
        manageButton.className = 'af-icon-btn';
        manageButton.textContent = 'Manage';
        manageButton.title = 'Edit, add, delete, or reset templates';
        manageButton.addEventListener('click', function() {
            container.classList.toggle('af-manage-open');
        });
        controls.appendChild(manageButton);
        bar.appendChild(controls);

        var closeButton = document.createElement('button');
        closeButton.type = 'button';
        closeButton.className = 'af-icon-btn';
        closeButton.textContent = '✕';
        closeButton.title = 'Hide Auto Fill';
        closeButton.addEventListener('click', function() {
            container.remove();
            createFloatingButton();
        });
        bar.appendChild(closeButton);
        container.appendChild(bar);

        var managePanel = document.createElement('div');
        managePanel.className = 'af-manage';

        var editButton = document.createElement('button');
        editButton.type = 'button';
        editButton.textContent = 'Edit';
        editButton.addEventListener('click', function() {
            showTemplateEditor();
        });
        managePanel.appendChild(editButton);

        var newTemplateButton = document.createElement('button');
        newTemplateButton.type = 'button';
        newTemplateButton.textContent = 'New';
        newTemplateButton.addEventListener('click', function() {
            createNewTemplate();
        });
        managePanel.appendChild(newTemplateButton);

        var deleteButton = document.createElement('button');
        deleteButton.type = 'button';
        deleteButton.className = 'af-danger';
        deleteButton.textContent = 'Delete';
        deleteButton.addEventListener('click', function() {
            if (confirm('Are you sure you want to delete this template?')) {
                deleteCurrentTemplate();
            }
        });
        managePanel.appendChild(deleteButton);

        var resetButton = document.createElement('button');
        resetButton.type = 'button';
        resetButton.className = 'af-danger';
        resetButton.textContent = 'Reset All';
        resetButton.addEventListener('click', function() {
            if (confirm('Are you sure you want to reset all templates to default? This will delete all custom templates.')) {
                resetAllTemplates();
            }
        });
        managePanel.appendChild(resetButton);

        container.appendChild(managePanel);
        getAutoFillMount().appendChild(container);
    }

    /**
     * Show template editor modal
     */
    function showTemplateEditor() {
        injectAutoFillStyles();

        var existingOverlay = document.getElementById('template-editor-overlay');
        if (existingOverlay) {
            existingOverlay.remove();
        }

        var overlay = document.createElement('div');
        overlay.id = 'template-editor-overlay';

        var modal = document.createElement('div');
        modal.className = 'af-modal';

        var template = getCurrentTemplate();
        if (!template) {
            if (debug) console.warn('Current template not found:', currentTemplate);
            return;
        }
        var data = template.data;

        modal.innerHTML = `
            <h3>Edit Template</h3>
            <div class="af-grid">
                <div>
                    <label>Template Name</label>
                    <input type="text" id="template-name" value="${escapeHtml(template.name)}">
                </div>
                <div>
                    <label>First Name</label>
                    <input type="text" id="edit-firstName" value="${escapeHtml(data.firstName)}">
                </div>
                <div>
                    <label>Last Name</label>
                    <input type="text" id="edit-lastName" value="${escapeHtml(data.lastName)}">
                </div>
                <div>
                    <label>Company/House Name</label>
                    <input type="text" id="edit-company" value="${escapeHtml(data.company)}">
                </div>
                <div>
                    <label>Phone Number</label>
                    <input type="text" id="edit-phone" value="${escapeHtml(data.phone)}">
                </div>
                <div>
                    <label>Street Address</label>
                    <input type="text" id="edit-street1" value="${escapeHtml(data.street1)}">
                </div>
                <div>
                    <label>Street Address 2</label>
                    <input type="text" id="edit-street2" value="${escapeHtml(data.street2)}">
                </div>
                <div>
                    <label>City</label>
                    <input type="text" id="edit-city" value="${escapeHtml(data.city)}">
                </div>
                <div>
                    <label>State/Province</label>
                    <input type="text" id="edit-state" value="${escapeHtml(data.state)}">
                </div>
                <div>
                    <label>Zip/Postal Code</label>
                    <input type="text" id="edit-zip" value="${escapeHtml(data.zip)}">
                </div>
            </div>
            <div class="af-actions">
                <button type="button" id="save-template" class="af-save">Save</button>
                <button type="button" id="cancel-edit" class="af-cancel">Cancel</button>
            </div>
        `;

        overlay.appendChild(modal);
        document.body.appendChild(overlay);

        // Add event listeners
        document.getElementById('save-template').addEventListener('click', function() {
            // Update template data
            templates[currentTemplate].name = document.getElementById('template-name').value;
            templates[currentTemplate].data = {
                firstName: document.getElementById('edit-firstName').value,
                lastName: document.getElementById('edit-lastName').value,
                company: document.getElementById('edit-company').value,
                phone: document.getElementById('edit-phone').value,
                street1: document.getElementById('edit-street1').value,
                street2: document.getElementById('edit-street2').value,
                city: document.getElementById('edit-city').value,
                state: document.getElementById('edit-state').value,
                zip: document.getElementById('edit-zip').value
            };

            saveTemplates();
            overlay.remove();
            refreshTemplateSelector();

            if (debug) console.log('Template saved:', currentTemplate);
        });

        document.getElementById('cancel-edit').addEventListener('click', function() {
            overlay.remove();
        });

        overlay.addEventListener('click', function(e) {
            if (e.target === overlay) {
                overlay.remove();
            }
        });
    }

    /**
     * Auto fill form fields with predefined data
     * @param {Object} data - The data object containing field values
     */
    function autoFillForm(data) {
        if (debug) console.log('Starting auto fill process...');

        // Fill text input fields
        var textFields = {
            'firstName': data.firstName,
            'lastName': data.lastName,
            'company': data.company,
            'phone': data.phone,
            'street1': data.street1,
            'street2': data.street2,
            'city': data.city,
            'zip': data.zip
        };

        // Fill each text field
        Object.keys(textFields).forEach(function(fieldId) {
            var element = document.getElementById(fieldId);
            if (element) {
                element.value = textFields[fieldId];
                // Trigger change event to ensure form validation recognizes the change
                element.dispatchEvent(new Event('input', { bubbles: true }));
                element.dispatchEvent(new Event('change', { bubbles: true }));
                if (debug) console.log('Filled field:', fieldId, 'with value:', textFields[fieldId]);
            } else {
                if (debug) console.warn('Field not found:', fieldId);
            }
        });

        // Handle state dropdown selection
        var stateElement = document.getElementById('state');
        if (stateElement) {
            // Try to find the option with the specified text
            var options = stateElement.options;
            for (var i = 0; i < options.length; i++) {
                if (options[i].text === data.state) {
                    stateElement.selectedIndex = i;
                    stateElement.dispatchEvent(new Event('change', { bubbles: true }));
                    if (debug) console.log('Selected state:', data.state);
                    break;
                }
            }
        } else {
            if (debug) console.warn('State dropdown not found');
        }

        if (debug) console.log('Auto fill process completed');
    }

    /**
     * Create a new template
     */
    function createNewTemplate() {
        var templateCount = Object.keys(templates).length + 1;
        var newTemplateKey = 'template' + templateCount;

        // Create new template with default values
        templates[newTemplateKey] = {
            name: 'New Template ' + templateCount,
            data: {
                firstName: '',
                lastName: '',
                company: '',
                phone: '',
                street1: '',
                street2: '',
                city: '',
                state: '',
                zip: ''
            }
        };

        // Set as current template
        currentTemplate = newTemplateKey;
        GM_setValue('currentTemplate', currentTemplate);

        // Save templates
        saveTemplates();

        refreshTemplateSelector();

        // Show editor for the new template
        showTemplateEditor();

        if (debug) console.log('Created new template:', newTemplateKey);
    }

    /**
     * Delete current template
     */
    function deleteCurrentTemplate() {
        if (Object.keys(templates).length <= 1) {
            alert('Cannot delete the last template. Please create a new one first.');
            return;
        }

        delete templates[currentTemplate];

        // Set first available template as current
        var availableTemplates = Object.keys(templates);
        currentTemplate = availableTemplates[0];
        GM_setValue('currentTemplate', currentTemplate);

        // Save templates
        saveTemplates();

        refreshTemplateSelector();

        if (debug) console.log('Deleted template, current:', currentTemplate);
    }

    /**
     * Reset all templates to default
     */
    function resetAllTemplates() {
        // Reset templates to default
        templates = cloneDefaultTemplates();
        currentTemplate = DEFAULT_TEMPLATE_KEY;

        // Save to storage
        GM_setValue('templates', templates);
        GM_setValue('currentTemplate', currentTemplate);

        refreshTemplateSelector();

        if (debug) console.log('All templates reset to default');
        alert('All templates have been reset to default values.');
    }

    /**
     * Create floating button to reopen template selector
     */
    function createFloatingButton() {
        injectAutoFillStyles();

        var existingFloatingButton = document.getElementById('template-floating-button');
        if (existingFloatingButton) {
            existingFloatingButton.remove();
        }

        var floatingButton = document.createElement('button');
        floatingButton.id = 'template-floating-button';
        floatingButton.type = 'button';
        floatingButton.textContent = 'Auto Fill';
        floatingButton.title = 'Open Auto Fill Templates';
        floatingButton.addEventListener('click', function() {
            createTemplateSelector();
        });

        getAutoFillMount().appendChild(floatingButton);
    }

    /**
     * Wait for page to load and then create template selector
     */
    function waitForPageAndInit() {
        // Check if we're on the correct page
        if (window.location.href.includes('/TradeUpProgram/Shipping')) {
            // Create template selector
            createTemplateSelector();

            // Auto fill with current template if form is ready
            var firstNameField = document.getElementById('firstName');
            if (firstNameField) {
                fillWithCurrentTemplate();
            }
        }
    }

    // Start the process when page loads
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', waitForPageAndInit);
    } else {
        waitForPageAndInit();
    }

})();