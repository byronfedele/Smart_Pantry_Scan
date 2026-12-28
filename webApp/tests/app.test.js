import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { JSDOM } from 'jsdom';
import fs from 'fs';
import path from 'path';
import { inventoryApp, barcodeScannerApp } from '../app.js';

const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');

describe('InHand (Smart Pantry Scan — Snapshot Pivot)', () => {
    let dom;

    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-12-26T12:00:00Z'));

        dom = new JSDOM(html, { url: 'http://localhost' });
        global.document = dom.window.document;
        global.window = dom.window;

        // Reset inventoryApp state to prevent leakage between tests
        inventoryApp.inventory = [];
        inventoryApp.filteredInventory = [];
        inventoryApp.selectedItems = [];
        inventoryApp.itemToDeleteId = null;
        inventoryApp.sortConfig = { key: 'spoilage', direction: 'asc' };

        const localStorageMock = (function() {
            let store = {};
            return {
                getItem(key) { return store[key] || null; },
                setItem(key, value) { store[key] = value.toString(); },
                clear() { store = {}; },
                removeItem(key) { delete store[key]; }
            };
        })();
        Object.defineProperty(window, 'localStorage', { value: localStorageMock, writable: true });
        global.localStorage = window.localStorage;
        global.alert = vi.fn();
        global.Event = dom.window.Event;
        global.fetch = vi.fn();

        Object.defineProperty(window, 'matchMedia', {
            writable: true,
            value: vi.fn().mockImplementation(query => ({
                matches: false,
                media: query,
                onchange: null,
                addListener: vi.fn(),
                removeListener: vi.fn(),
                addEventListener: vi.fn(),
                removeEventListener: vi.fn(),
                dispatchEvent: vi.fn(),
            })),
        });

        global.ZXing = {
            BrowserMultiFormatReader: class {
                constructor() {}
                decodeFromVideoDevice() {}
                reset() {}
            },
            BarcodeFormat: { EAN_13: 'EAN_13', UPC_A: 'UPC_A' },
            DecodeHintType: { POSSIBLE_FORMATS: 'POSSIBLE_FORMATS' }
        };

        window.barcodeScannerApp = barcodeScannerApp;
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    it('should have a logo', () => {
        inventoryApp.init();
        const logo = document.querySelector('header img');
        expect(logo).not.toBeNull();
        expect(logo.alt).toBe('InHand Logo');
    });

    it('starts with a clean empty state when localStorage is empty', () => {
        inventoryApp.init();
        expect(inventoryApp.inventory).toEqual([]);
        expect(inventoryApp.filteredInventory).toEqual([]);
        expect(document.getElementById('exportBar').classList.contains('hidden')).toBe(true);
        const noResults = document.getElementById('no-results');
        expect(noResults.classList.contains('hidden')).toBe(false);
        expect(noResults.textContent).toContain('Your snapshot is empty. Tap the barcode icon or + to start scanning your kitchen.');
    });

    describe('HTML cleanup checks', () => {
        it('removes tesseract.js, location UI, pagination, and heavy filter toggles', () => {
            expect(document.querySelector('script[src*="tesseract"]')).toBeNull();
            expect(document.getElementById('itemLocation')).toBeNull();
            expect(document.getElementById('location-list')).toBeNull();
            expect(document.getElementById('locationFilters')).toBeNull();
            expect(document.getElementById('pagination')).toBeNull();
            expect(document.getElementById('showSelected')).toBeNull();
            expect(document.getElementById('showSpoiled')).toBeNull();
            expect(document.getElementById('showExpiringSoon')).toBeNull();
            expect(document.getElementById('expiringDays')).toBeNull();
            expect(document.getElementById('clearAllFiltersBtn')).toBeNull();
            expect(document.querySelector('label[for="isDiscrete"]').textContent.trim()).toBe('Track by count (e.g., 6 bananas, not 1L milk)');
        });

        it('adds inline playback attributes on barcodeVideo for iOS Safari', () => {
            const video = document.getElementById('barcodeVideo');
            expect(video.hasAttribute('playsinline')).toBe(true);
            expect(video.hasAttribute('muted')).toBe(true);
            expect(video.hasAttribute('autoplay')).toBe(true);
        });

        it('uses valid relative webp icon paths in manifest.json', () => {
            const manifest = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../manifest.json'), 'utf8'));
            expect(manifest.name).toBe('InHand');
            expect(manifest.short_name).toBe('InHand');
            expect(manifest.display).toBe('standalone');
            expect(manifest.theme_color).toBe('#10B981');
            expect(manifest.icons.length).toBeGreaterThan(0);
            manifest.icons.forEach(icon => {
                expect(icon.src.startsWith('icons/')).toBe(true);
                expect(icon.type).toBe('image/webp');
                expect(fs.existsSync(path.resolve(__dirname, '..', icon.src))).toBe(true);
            });
        });
    });

    describe('Inventory Management (CRUD without location)', () => {
        beforeEach(() => {
            inventoryApp.init();
            inventoryApp.inventory = [
                { id: 1, name: 'Milk', quantity: 1, unit: 'Liter', isDiscrete: false, remainingRatio: 0.75, dateAdded: '2026-12-20T10:00:00Z', perishableDate: '2026-12-30T10:00:00Z', lastModified: '2026-12-20T10:00:00Z', barcode: '', imageSmallUrl: '', url: '' },
                { id: 2, name: 'Bananas', quantity: 6, unit: 'units', isDiscrete: true, remainingRatio: 1, dateAdded: '2026-12-25T11:30:00Z', perishableDate: '2026-12-28T11:30:00Z', lastModified: '2026-12-25T11:30:00Z', imageSmallUrl: '', url: '' },
            ];
            inventoryApp.render();
        });

        it('adds a new continuous item without location', () => {
            const initialCount = inventoryApp.inventory.length;
            document.getElementById('itemName').value = 'Almond Milk';
            document.getElementById('itemQuantityNumeric').value = '1';
            document.getElementById('itemUnit').value = 'L';
            document.getElementById('remainingRatio').value = '80';
            document.getElementById('perishableDateInput').value = '2027-01-10';
            document.getElementById('isDiscrete').checked = false;

            inventoryApp.handleFormSubmit({ preventDefault: vi.fn() });

            expect(inventoryApp.inventory.length).toBe(initialCount + 1);
            const newItem = inventoryApp.inventory[inventoryApp.inventory.length - 1];
            expect(newItem.name).toBe('Almond Milk');
            expect(newItem.remainingRatio).toBe(0.8);
            expect(newItem.barcode).toBe('');
            expect('location' in newItem).toBe(false);
        });

        it('adds a new discrete item without location', () => {
            const initialCount = inventoryApp.inventory.length;
            document.getElementById('itemName').value = 'Eggs';
            document.getElementById('discreteItemQuantity').value = '12';
            document.getElementById('perishableDateInput').value = '2027-01-15';
            document.getElementById('isDiscrete').checked = true;

            inventoryApp.handleFormSubmit({ preventDefault: vi.fn() });

            expect(inventoryApp.inventory.length).toBe(initialCount + 1);
            const newItem = inventoryApp.inventory[inventoryApp.inventory.length - 1];
            expect(newItem.name).toBe('Eggs');
            expect(newItem.quantity).toBe(12);
            expect(newItem.unit).toBe('');
            expect(newItem.isDiscrete).toBe(true);
            expect(newItem.remainingRatio).toBe(1);
            expect('location' in newItem).toBe(false);
        });

        it('edits an existing item without location and avoids "undefined" barcode', () => {
            const itemWithoutBarcode = inventoryApp.inventory[1];
            inventoryApp.openItemForm(itemWithoutBarcode);
            expect(document.getElementById('itemBarcode').value).toBe('');

            document.getElementById('itemName').value = 'Organic Bananas';
            inventoryApp.handleFormSubmit({ preventDefault: vi.fn() });

            const updated = inventoryApp.inventory.find(i => i.id === 2);
            expect(updated.name).toBe('Organic Bananas');
            expect(updated.barcode).toBe('');
            expect('location' in updated).toBe(false);
        });

        it('deletes a single item', () => {
            inventoryApp.itemToDeleteId = 1;
            inventoryApp.handleDelete();
            expect(inventoryApp.inventory.find(item => item.id === 1)).toBeUndefined();
            expect(inventoryApp.inventory.length).toBe(1);
        });

        it('shows the export bar when inventory is non-empty', () => {
            expect(document.getElementById('exportBar').classList.contains('hidden')).toBe(false);
        });
    });

    describe('Search, Sort, and Select-All Mass Delete', () => {
        beforeEach(() => {
            inventoryApp.init();
            inventoryApp.inventory = [
                { id: 1, name: 'Sweet Corn', quantity: 2, unit: 'cans', isDiscrete: true, remainingRatio: 1, dateAdded: '2026-12-20T10:00:00Z', perishableDate: '2027-06-01T10:00:00Z', barcode: '111' },
                { id: 2, name: 'Creamed Corn', quantity: 1, unit: 'can', isDiscrete: true, remainingRatio: 1, dateAdded: '2026-12-21T10:00:00Z', perishableDate: '2027-05-01T10:00:00Z', barcode: '222' },
                { id: 3, name: 'Milk', quantity: 1, unit: 'Liter', isDiscrete: false, remainingRatio: 0.5, dateAdded: '2026-12-22T10:00:00Z', perishableDate: '2026-12-30T10:00:00Z', barcode: '333' },
                { id: 4, name: 'Apples', quantity: 5, unit: 'units', isDiscrete: true, remainingRatio: 1, dateAdded: '2026-12-23T10:00:00Z', perishableDate: '2027-01-05T10:00:00Z', barcode: '' },
            ];
            inventoryApp.render();
        });

        it('filters by item name', () => {
            document.getElementById('search').value = 'milk';
            inventoryApp.handleFilterChange({ target: document.getElementById('search') });
            expect(inventoryApp.filteredInventory.length).toBe(1);
            expect(inventoryApp.filteredInventory[0].name).toBe('Milk');
        });

        it('sorts by name ascending', () => {
            const sortBy = document.getElementById('sortBy');
            sortBy.value = 'name_asc';
            inventoryApp.handleSortChange({ target: sortBy });
            expect(inventoryApp.filteredInventory[0].name).toBe('Apples');
        });

        it('Search -> Select All visible -> Delete removes only matched items ("corn")', () => {
            const search = document.getElementById('search');
            search.value = 'corn';
            inventoryApp.handleFilterChange({ target: search });

            expect(inventoryApp.filteredInventory.map(i => i.id)).toEqual([2, 1]);

            inventoryApp.toggleAllCheckboxes(true);
            expect(inventoryApp.selectedItems).toEqual([2, 1]);
            expect(inventoryApp.selectedItems).not.toContain(3);
            expect(inventoryApp.selectedItems).not.toContain(4);
            expect(document.getElementById('deleteSelectedBtn').classList.contains('hidden')).toBe(false);

            inventoryApp.openConfirmDeleteSelectedModal();
            document.getElementById('confirmDeleteBtn').click();

            expect(inventoryApp.inventory.map(i => i.id).sort()).toEqual([3, 4]);
            expect(inventoryApp.selectedItems).toEqual([]);
        });

        it('resets confirmModal back to single-delete defaults after bulk delete and clear-all', () => {
            // Bulk delete flow
            inventoryApp.selectedItems = [1, 2];
            inventoryApp.openConfirmDeleteSelectedModal();
            expect(document.getElementById('confirmModalTitle').textContent).toBe('Delete 2 Items');
            document.getElementById('confirmDeleteBtn').click();
            vi.runAllTimers();

            expect(document.getElementById('confirmModalTitle').textContent).toBe('Confirm Deletion');
            expect(document.querySelector('#confirmModal p').textContent).toBe('Are you sure you want to delete this item? This action cannot be undone.');
            expect(document.getElementById('confirmDeleteBtn').textContent).toBe('Delete');

            // Verify single delete handler was restored
            inventoryApp.itemToDeleteId = 3;
            document.getElementById('confirmDeleteBtn').click();
            expect(inventoryApp.inventory.find(i => i.id === 3)).toBeUndefined();
            expect(inventoryApp.inventory.find(i => i.id === 4)).toBeDefined();

            // Clear-all flow
            inventoryApp.openConfirmClearAllModal();
            expect(document.getElementById('confirmModalTitle').textContent).toBe('Clear Snapshot');
            expect(document.getElementById('confirmDeleteBtn').textContent).toBe('Clear All');
            document.getElementById('confirmDeleteBtn').click();
            vi.runAllTimers();

            expect(inventoryApp.inventory).toEqual([]);
            expect(document.getElementById('confirmModalTitle').textContent).toBe('Confirm Deletion');
            expect(document.getElementById('confirmDeleteBtn').textContent).toBe('Delete');
        });
    });

    describe('Snapshot Exports (AI Prompt & CSV)', () => {
        beforeEach(() => {
            inventoryApp.init();
            inventoryApp.inventory = [
                {
                    id: 1,
                    name: 'Yogurt, "Greek" Style',
                    quantity: 1,
                    unit: 'tub',
                    isDiscrete: false,
                    remainingRatio: 0.4,
                    dateAdded: '2026-12-20T12:00:00Z',
                    perishableDate: '2026-12-24T12:00:00Z', // 2 days expired
                    barcode: '0123456789'
                },
                {
                    id: 2,
                    name: 'Bananas',
                    quantity: 4,
                    unit: '',
                    isDiscrete: true,
                    remainingRatio: 1,
                    dateAdded: '2026-12-25T12:00:00Z',
                    perishableDate: '2026-12-28T12:00:00Z', // 2 days left
                    barcode: ''
                },
                {
                    id: 3,
                    name: 'Beans, Black',
                    quantity: 3,
                    unit: 'cans',
                    isDiscrete: true,
                    remainingRatio: 1,
                    dateAdded: '2026-12-10T12:00:00Z',
                    perishableDate: '2027-12-10T12:00:00Z',
                    barcode: '9876543210'
                },
                {
                    id: 4,
                    name: 'Olive Oil',
                    quantity: 500,
                    unit: 'ml',
                    isDiscrete: false,
                    remainingRatio: 0.65,
                    dateAdded: '2026-11-01T12:00:00Z',
                    perishableDate: null,
                    barcode: ''
                }
            ];
        });

        it('generatePromptText() outputs clean pipe-separated format and trims/simplifies units', () => {
            inventoryApp.inventory.push(
                {
                    id: 5,
                    name: '  Salsa  ',
                    quantity: 1,
                    unit: '',
                    isDiscrete: false,
                    remainingRatio: 0.84,
                    dateAdded: '2026-12-20T12:00:00Z',
                    perishableDate: '2027-01-02T12:00:00Z',
                    barcode: ''
                },
                {
                    id: 6,
                    name: 'Pasta   Sauce',
                    quantity: 1,
                    unit: 'units',
                    isDiscrete: false,
                    remainingRatio: 1,
                    dateAdded: '2026-12-20T12:00:00Z',
                    perishableDate: '2027-01-27T12:00:00Z',
                    barcode: ''
                },
                {
                    id: 7,
                    name: 'Avocado',
                    quantity: 1,
                    unit: 'unit',
                    isDiscrete: true,
                    remainingRatio: 1,
                    dateAdded: '2026-12-26T12:00:00Z',
                    perishableDate: '2026-12-27T12:00:00Z',
                    barcode: ''
                }
            );

            const prompt = inventoryApp.generatePromptText();
            const lines = prompt.split('\n');

            expect(lines[0]).toBe('Kitchen Inventory Snapshot (2026-12-26)');
            expect(lines[1]).toBe('- Yogurt, "Greek" Style | 40% of 1 tub | Expired (2026-12-24)');
            expect(lines[2]).toBe('- Bananas | 4 units | Expires in 2 days (2026-12-28)');
            expect(lines[3]).toBe('- Beans, Black | 3 cans | Expires in 349 days (2027-12-10)');
            expect(lines[4]).toBe('- Olive Oil | 65% of 500 ml | No expiration date');
            expect(lines[5]).toBe('- Salsa | 84% | Expires in 7 days (2027-01-02)');
            expect(lines[6]).toBe('- Pasta Sauce | Full | Expires in 32 days (2027-01-27)');
            expect(lines[7]).toBe('- Avocado | 1 unit | Expires in 1 day (2026-12-27)');
        });

        it('copyAsPrompt() copies prompt via clipboard API and shows temporary feedback', async () => {
            const writeText = vi.fn().mockResolvedValue(undefined);
            Object.defineProperty(navigator, 'clipboard', {
                configurable: true,
                value: { writeText }
            });

            await inventoryApp.copyAsPrompt();
            expect(writeText).toHaveBeenCalledWith(inventoryApp.generatePromptText());
            expect(document.getElementById('copyPromptBtnLabel').textContent).toBe('Copied!');

            vi.advanceTimersByTime(2000);
            expect(document.getElementById('copyPromptBtnLabel').textContent).toBe('Copy as AI Prompt');
        });

        it('generateCsv() outputs exact headers and properly escapes commas/quotes', () => {
            const csv = inventoryApp.generateCsv();
            const lines = csv.split('\n');

            expect(lines[0]).toBe('Name,Type,Quantity,Unit,Remaining %,Expiration Date,Days Remaining,Status,Barcode');
            expect(lines[1]).toBe('"Yogurt, ""Greek"" Style",Continuous,1,tub,40,2026-12-24,-2,Expired,0123456789');
            expect(lines[2]).toBe('Bananas,Discrete,4,,100,2026-12-28,2,Expiring Soon,');
            expect(lines[3]).toBe('"Beans, Black",Discrete,3,,100,2027-12-10,349,Fresh,9876543210');
            expect(lines[4]).toBe('Olive Oil,Continuous,500,ml,65,,,No date,');
        });

        it('exportCsv() downloads a dated CSV Blob without Capacitor', () => {
            const createObjectURL = vi.fn().mockReturnValue('blob:mock-url');
            const revokeObjectURL = vi.fn();
            const origCreate = global.URL.createObjectURL;
            const origRevoke = global.URL.revokeObjectURL;
            global.URL.createObjectURL = createObjectURL;
            global.URL.revokeObjectURL = revokeObjectURL;

            let clickedAnchor = null;
            const origCreateElement = document.createElement.bind(document);
            vi.spyOn(document, 'createElement').mockImplementation((tag) => {
                const el = origCreateElement(tag);
                if (tag === 'a') {
                    el.click = vi.fn(() => { clickedAnchor = el; });
                }
                return el;
            });

            inventoryApp.exportCsv();

            expect(createObjectURL).toHaveBeenCalledTimes(1);
            expect(clickedAnchor).not.toBeNull();
            expect(clickedAnchor.download).toBe('inhand-snapshot-2026-12-26.csv');
            expect(clickedAnchor.href).toBe('blob:mock-url');
            expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');

            global.URL.createObjectURL = origCreate;
            global.URL.revokeObjectURL = origRevoke;
        });
    });

    describe('Pure Web Barcode Scanner', () => {
        beforeEach(() => {
            delete window.Capacitor;
            inventoryApp.init();
            Object.defineProperty(window, 'isSecureContext', {
                configurable: true,
                value: true
            });
            Object.defineProperty(navigator, 'mediaDevices', {
                configurable: true,
                value: { getUserMedia: vi.fn() }
            });
        });

        it('calls ZXing decodeFromVideoDevice directly without window.Capacitor', async () => {
            const decodeSpy = vi.fn().mockResolvedValue(undefined);
            barcodeScannerApp.codeReader = {
                decodeFromVideoDevice: decodeSpy,
                reset: vi.fn()
            };

            await barcodeScannerApp.startScan();

            expect(barcodeScannerApp.cameraPlugin).toBeUndefined();
            expect(decodeSpy).toHaveBeenCalledTimes(1);
            expect(document.getElementById('barcodeStatus').textContent).toBe('Searching for barcode...');
            expect(document.getElementById('barcodeScanModal').classList.contains('hidden')).toBe(false);
        });

        it('shows a helpful message when camera permission is denied', async () => {
            const deniedErr = new Error('Permission denied');
            deniedErr.name = 'NotAllowedError';
            barcodeScannerApp.codeReader = {
                decodeFromVideoDevice: vi.fn().mockRejectedValue(deniedErr),
                reset: vi.fn()
            };

            await barcodeScannerApp.startScan();

            expect(document.getElementById('barcodeStatus').textContent).toContain('Camera permission denied');
        });

        it('shows an HTTPS warning when not in a secure context', async () => {
            Object.defineProperty(window, 'isSecureContext', {
                configurable: true,
                value: false
            });
            const decodeSpy = vi.fn();
            barcodeScannerApp.codeReader = {
                decodeFromVideoDevice: decodeSpy,
                reset: vi.fn()
            };

            await barcodeScannerApp.startScan();

            expect(decodeSpy).not.toHaveBeenCalled();
            expect(document.getElementById('barcodeStatus').textContent).toContain('HTTPS');
        });
    });

    describe('UI and Responsiveness', () => {
        beforeEach(() => {
            inventoryApp.init();
        });

        it('switches to card view on smaller screens', () => {
            Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 500 });
            window.dispatchEvent(new window.Event('resize'));
            expect(document.getElementById('inventory-table-container').classList.contains('hidden')).toBe(true);
            expect(document.getElementById('inventory-cards').classList.contains('hidden')).toBe(false);
        });

        it('switches theme and persists in localStorage', () => {
            const setItemSpy = vi.spyOn(window.localStorage, 'setItem');
            document.documentElement.classList.remove('dark');
            inventoryApp.toggleTheme();
            expect(setItemSpy).toHaveBeenCalledWith('theme', 'dark');
        });

        it('opens and closes the add/edit item modal', () => {
            const itemModal = document.getElementById('itemModal');
            expect(itemModal.classList.contains('hidden')).toBe(true);
            inventoryApp.openItemForm();
            expect(itemModal.classList.contains('hidden')).toBe(false);
            inventoryApp.closeModal(itemModal);
            vi.runAllTimers();
            expect(itemModal.classList.contains('hidden')).toBe(true);
        });

        it('opens and closes the confirmation modal', () => {
            const confirmModal = document.getElementById('confirmModal');
            expect(confirmModal.classList.contains('hidden')).toBe(true);
            inventoryApp.openConfirmModal(1);
            expect(confirmModal.classList.contains('hidden')).toBe(false);
            inventoryApp.closeModal(confirmModal);
            vi.runAllTimers();
            expect(confirmModal.classList.contains('hidden')).toBe(true);
        });
    });
});
