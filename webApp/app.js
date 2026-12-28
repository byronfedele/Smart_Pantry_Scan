export const inventoryApp = {
    inventory: [],
    filteredInventory: [],
    sortConfig: { key: 'spoilage', direction: 'asc' },
    itemToDeleteId: null,
    selectedItems: [],

    init() {
        this.initDOMElements();
        this.loadTheme();
        // Re-check theme after a short delay to catch system theme in mobile webviews
        setTimeout(() => this.loadTheme(), 50);
        this.loadInventory();
        this.addEventListeners();
        this.render();
        if (typeof window !== 'undefined' && window.barcodeScannerApp) {
            window.barcodeScannerApp.init(this);
        }
    },

    initDOMElements() {
        this.themeToggle = document.getElementById('theme-toggle');
        this.donateBtn = document.getElementById('donateBtn');
        this.addItemBtn = document.getElementById('addItemBtn');
        this.scanBarcodeInFormBtn = document.getElementById('scanBarcodeInFormBtn');
        this.scanBarcodeBtn = document.getElementById('scanBarcodeBtn');
        this.itemModal = document.getElementById('itemModal');
        this.closeItemModalBtn = document.getElementById('closeItemModalBtn');
        this.cancelBarcodeScanBtn = document.getElementById('cancelBarcodeScanBtn');
        this.interactionModal = document.getElementById('interactionModal');
        this.interactionList = document.getElementById('interactionList');
        this.interactionCancelBtn = document.getElementById('interactionCancelBtn');
        this.interactionAddNewBtn = document.getElementById('interactionAddNewBtn');
        this.confirmModal = document.getElementById('confirmModal');
        this.confirmModalTitle = document.getElementById('confirmModalTitle');
        this.confirmModalBody = document.querySelector('#confirmModal p');
        this.confirmCancelBtn = document.getElementById('confirmCancelBtn');
        this.confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
        this.selectAllCheckbox = document.getElementById('selectAllCheckbox');
        this.deleteSelectedBtn = document.getElementById('deleteSelectedBtn');
        this.exportBar = document.getElementById('exportBar');
        this.copyPromptBtn = document.getElementById('copyPromptBtn');
        this.copyPromptBtnLabel = document.getElementById('copyPromptBtnLabel');
        this.exportCsvBtn = document.getElementById('exportCsvBtn');
        this.clearAllBtn = document.getElementById('clearAllBtn');
        this.itemForm = document.getElementById('itemForm');
        this.itemImage = document.getElementById('itemImage');
        this.itemUrl = document.getElementById('itemUrl');
        this.itemQuantityNumeric = document.getElementById('itemQuantityNumeric');
        this.itemUnit = document.getElementById('itemUnit');
        this.tableBody = document.getElementById('inventory-table-body');
        this.inventoryTableContainer = document.getElementById('inventory-table-container');
        this.inventoryCardsContainer = document.getElementById('inventory-cards');
        this.inventoryCardList = document.getElementById('inventory-card-list');
        this.searchInput = document.getElementById('search');
        this.noResultsDiv = document.getElementById('no-results');
        this.noResultsTitle = document.getElementById('no-results-title');
        this.noResultsSubtitle = document.getElementById('no-results-subtitle');
        this.barcodeVideo = document.getElementById('barcodeVideo');
        this.barcodeStatusEl = document.getElementById('barcodeStatus');
        this.toggleFlashlightBtn = document.getElementById('toggleFlashlightBtn');
        this.isDiscrete = document.getElementById('isDiscrete');
        this.continuousQuantityInput = document.getElementById('continuousQuantityInput');
        this.discreteQuantityCounter = document.getElementById('discreteQuantityCounter');
        this.discreteItemQuantity = document.getElementById('discreteItemQuantity');
        this.decrementDiscreteQuantity = document.getElementById('decrementDiscreteQuantity');
        this.incrementDiscreteQuantity = document.getElementById('incrementDiscreteQuantity');
        this.remainingQuantitySliderContainer = document.getElementById('remainingQuantitySliderContainer');
        this.remainingRatio = document.getElementById('remainingRatio');
        this.remainingRatioValue = document.getElementById('remainingRatioValue');
        this.perishableDateInput = document.getElementById('perishableDateInput');
        this.quickAdd1Day = document.getElementById('quickAdd1Day');
        this.quickAdd7Days = document.getElementById('quickAdd7Days');
        this.quickAdd1Month = document.getElementById('quickAdd1Month');
        this.quickAdd1Year = document.getElementById('quickAdd1Year');
        this.resetPerishableDate = document.getElementById('resetPerishableDate');
        this.deleteItemBtn = document.getElementById('deleteItemBtn');
        this.sortBy = document.getElementById('sortBy');
    },

    addEventListeners() {
        this.themeToggle.addEventListener('click', () => this.toggleTheme());
        this.donateBtn.addEventListener('click', () => window.open('https://ko-fi.com/kofisupporter49538', '_blank'));
        this.addItemBtn.addEventListener('click', () => this.openItemForm());
        this.scanBarcodeInFormBtn.addEventListener('click', () => window.barcodeScannerApp.startScan());
        this.scanBarcodeBtn.addEventListener('click', () => window.barcodeScannerApp.startScan());
        this.closeItemModalBtn.addEventListener('click', () => this.closeModal(this.itemModal));
        this.cancelBarcodeScanBtn.addEventListener('click', () => window.barcodeScannerApp.stopScan());
        this.toggleFlashlightBtn.addEventListener('click', () => window.barcodeScannerApp.toggleFlashlight());
        this.itemForm.addEventListener('submit', (e) => this.handleFormSubmit(e));
        this.interactionCancelBtn.addEventListener('click', () => this.closeModal(this.interactionModal));
        this.interactionAddNewBtn.addEventListener('click', () => this.addNewItemFromInteraction());
        this.interactionList.addEventListener('click', (e) => this.handleInteraction(e));
        this.resetConfirmModal();
        this.selectAllCheckbox.addEventListener('change', (e) => this.toggleAllCheckboxes(e.target.checked));
        this.deleteSelectedBtn.addEventListener('click', () => this.openConfirmDeleteSelectedModal());
        this.copyPromptBtn.addEventListener('click', () => this.copyAsPrompt());
        this.exportCsvBtn.addEventListener('click', () => this.exportCsv());
        this.clearAllBtn.addEventListener('click', () => this.openConfirmClearAllModal());
        this.tableBody.addEventListener('click', (e) => this.handleTableActions(e));
        this.inventoryCardsContainer.addEventListener('click', (e) => this.handleCardActions(e));

        this.inventoryCardList.addEventListener('contextmenu', (e) => {
            const card = e.target.closest('div[data-id]');
            if (card) {
                e.preventDefault();
                const itemId = parseInt(card.dataset.id, 10);
                if (this.selectedItems.includes(itemId)) {
                    this.showClearSelectionOptions(itemId);
                } else {
                    this.showSelectAllConfirmation();
                }
            }
        });

        this.searchInput.addEventListener('input', (e) => this.handleFilterChange(e));
        this.deleteItemBtn.addEventListener('click', () => this.openConfirmModal(document.getElementById('itemId').value));
        this.sortBy.addEventListener('change', (e) => this.handleSortChange(e));
        window.addEventListener('resize', () => this.render());

        this.isDiscrete.addEventListener('change', () => {
            if (this.isDiscrete.checked) {
                this.continuousQuantityInput.classList.add('hidden');
                this.discreteQuantityCounter.classList.remove('hidden');
                this.remainingQuantitySliderContainer.style.display = 'none';
                this.itemQuantityNumeric.required = false;
            } else {
                this.continuousQuantityInput.classList.remove('hidden');
                this.discreteQuantityCounter.classList.add('hidden');
                this.remainingQuantitySliderContainer.style.display = 'block';
                this.itemQuantityNumeric.required = true;
            }
        });
        this.remainingRatio.addEventListener('input', () => {
            this.remainingRatioValue.textContent = `${this.remainingRatio.value}%`;
        });
        this.decrementDiscreteQuantity.addEventListener('click', () => {
            let currentValue = parseInt(this.discreteItemQuantity.value, 10);
            if (currentValue > 0) this.discreteItemQuantity.value = currentValue - 1;
        });
        this.incrementDiscreteQuantity.addEventListener('click', () => {
            let currentValue = parseInt(this.discreteItemQuantity.value, 10);
            this.discreteItemQuantity.value = currentValue + 1;
        });

        this.quickAdd1Day.addEventListener('click', () => this.handleQuickAdd(1, 'days'));
        this.quickAdd7Days.addEventListener('click', () => this.handleQuickAdd(7, 'days'));
        this.quickAdd1Month.addEventListener('click', () => this.handleQuickAdd(1, 'months'));
        this.quickAdd1Year.addEventListener('click', () => this.handleQuickAdd(1, 'years'));
        this.resetPerishableDate.addEventListener('click', () => this.handleResetPerishableDate());
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
            // Only apply system theme if user has NOT made a manual selection
            if (!localStorage.getItem('theme')) {
                const isDark = e.matches;
                document.documentElement.classList.toggle('dark', isDark);
                this.updateThemeIcons(isDark);
            }
        });
    },

    loadTheme() {
        const userPreference = localStorage.getItem('theme');
        const systemPreference = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        const isDark = userPreference ? userPreference === 'dark' : systemPreference === 'dark';
        
        document.documentElement.classList.toggle('dark', isDark);
        // Show sun in dark mode, moon in light mode
        document.getElementById('theme-icon-light').classList.toggle('hidden', !isDark);
        document.getElementById('theme-icon-dark').classList.toggle('hidden', isDark);
    },

    toggleTheme() {
        const isDark = document.documentElement.classList.toggle('dark');
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
        this.updateThemeIcons(isDark);
    },

    updateThemeIcons(isDark) {
        document.getElementById('theme-icon-light').classList.toggle('hidden', !isDark);
        document.getElementById('theme-icon-dark').classList.toggle('hidden', isDark);
    },

    loadInventory() {
        const stored = localStorage.getItem('inventory');
        if (stored) {
            this.inventory = JSON.parse(stored);
        } else {
            this.inventory = [];
        }
    },

    saveInventory() {
        localStorage.setItem('inventory', JSON.stringify(this.inventory));
    },

    openModal(modal) {
        modal.classList.remove('hidden');
        modal.firstElementChild.classList.add('modal-enter-active');
    },

    closeModal(modal) {
        modal.firstElementChild.classList.remove('modal-enter-active');
        setTimeout(() => {
            modal.classList.add('hidden');
            if (modal.id === 'confirmModal') {
                this.resetConfirmModal();
            }
        }, 300);
    },

    resetConfirmModal() {
        const deselectThisBtn = document.getElementById('deselectThisBtn');
        if (deselectThisBtn) deselectThisBtn.remove();
        if (this.confirmModalTitle) {
            this.confirmModalTitle.textContent = 'Confirm Deletion';
        }
        if (this.confirmModalBody) {
            this.confirmModalBody.textContent = 'Are you sure you want to delete this item? This action cannot be undone.';
        }
        if (this.confirmDeleteBtn) {
            this.confirmDeleteBtn.textContent = 'Delete';
            this.confirmDeleteBtn.onclick = () => this.handleDelete();
        }
        if (this.confirmCancelBtn) {
            this.confirmCancelBtn.onclick = () => this.closeModal(this.confirmModal);
        }
    },

    openItemForm(item = null) {
        this.itemForm.reset();
        document.getElementById('modalTitle').textContent = item ? 'Edit Item' : 'Add New Item';
        this.scanBarcodeInFormBtn.classList.toggle('hidden', !!item);

        const itemIdInput = document.getElementById('itemId');
        const itemBarcodeInput = document.getElementById('itemBarcode');
        const itemImageElement = document.getElementById('itemImage');

        itemIdInput.value = item ? item.id : '';
        itemBarcodeInput.value = item ? (item.barcode || '') : '';
        this.currentItemDateAdded = item ? new Date(item.dateAdded) : new Date();

        if (item) {
            document.getElementById('itemName').value = item.name;
            
            if (item.imageSmallUrl) { // Check if there's a stored image URL
                itemImageElement.src = item.imageSmallUrl;
                itemImageElement.classList.remove('hidden'); // Show the image
            } else {
                itemImageElement.src = ''; // Set to empty string
                itemImageElement.classList.add('hidden'); // Hide the image
            }

            document.getElementById('itemUrl').value = item.url || '';
            document.getElementById('isDiscrete').checked = item.isDiscrete || false;

            if (item.isDiscrete) {
                this.discreteItemQuantity.value = item.quantity;
            } else {
                document.getElementById('itemQuantityNumeric').value = item.quantity;
                document.getElementById('itemUnit').value = item.unit || '';
                this.remainingRatio.value = (item.remainingRatio !== undefined) ? (item.remainingRatio * 100) : 100;
                this.remainingRatioValue.textContent = `${this.remainingRatio.value}%`;
            }
            this.perishableDateInput.value = item.perishableDate ? item.perishableDate.split('T')[0] : '';
        } else {
            // Handle item image for new item
            itemImageElement.src = ''; // Always empty src for new items
            itemImageElement.classList.add('hidden'); // Always hidden for new items
            document.getElementById('isDiscrete').checked = false;
            document.getElementById('itemQuantityNumeric').value = 1;
            document.getElementById('itemUnit').value = '';
            this.remainingRatio.value = 100;
            this.remainingRatioValue.textContent = '100%';
            const oneWeekFromNow = new Date();
            oneWeekFromNow.setDate(oneWeekFromNow.getDate() + 7);
            this.perishableDateInput.valueAsDate = oneWeekFromNow;
        }

        this.deleteItemBtn.classList.toggle('hidden', !item);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const minDate = new Date(Math.max(today.getTime(), this.currentItemDateAdded.getTime()));
        this.perishableDateInput.min = minDate.toISOString().split('T')[0];

        this.isDiscrete.dispatchEvent(new Event('change'));
        this.openModal(this.itemModal);
    },

    openConfirmModal(id) {
        this.resetConfirmModal();
        this.itemToDeleteId = id;
        this.openModal(this.confirmModal);
    },

    handleQuickAdd(amount, unit) {
        const currentDate = new Date(this.perishableDateInput.value || new Date());
        let newDate = new Date(currentDate);
        if (unit === 'days') newDate.setDate(newDate.getDate() + amount);
        if (unit === 'months') newDate.setMonth(newDate.getMonth() + amount);
        if (unit === 'years') newDate.setFullYear(newDate.getFullYear() + amount);
        this.perishableDateInput.valueAsDate = newDate;
    },

    handleResetPerishableDate() {
        this.perishableDateInput.valueAsDate = new Date();
    },

    handleFormSubmit(e) {
        e.preventDefault();
        const id = document.getElementById('itemId').value;
        const isDiscrete = document.getElementById('isDiscrete').checked;

        const name = document.getElementById('itemName').value;
        const perishableDate = document.getElementById('perishableDateInput').value;
        const quantityNumeric = document.getElementById('itemQuantityNumeric').value;

        if (!name || !perishableDate) {
            return;
        }

        if (!isDiscrete && !quantityNumeric) {
            return;
        }

        const newItem = {
            barcode: document.getElementById('itemBarcode').value || '',
            name: document.getElementById('itemName').value,
            quantity: isDiscrete ? parseInt(this.discreteItemQuantity.value, 10) : parseInt(document.getElementById('itemQuantityNumeric').value, 10),
            unit: isDiscrete ? '' : document.getElementById('itemUnit').value,
            isDiscrete: isDiscrete,
            remainingRatio: isDiscrete ? 1 : (parseInt(document.getElementById('remainingRatio').value, 10) / 100),
            perishableDate: document.getElementById('perishableDateInput').value ? new Date(document.getElementById('perishableDateInput').value).toISOString() : null,
            lastModified: new Date().toISOString(),
            imageSmallUrl: (document.getElementById('itemImage').src === window.location.href || document.getElementById('itemImage').src === '') ? '' : document.getElementById('itemImage').src,
            url: document.getElementById('itemUrl').value,
        };

        if (id) {
            const index = this.inventory.findIndex(item => item.id == id);
            if (index !== -1) {
                newItem.dateAdded = this.inventory[index].dateAdded;
                this.inventory[index] = { ...this.inventory[index], ...newItem };
            }
        } else {
            newItem.id = Date.now();
            newItem.dateAdded = new Date().toISOString();
            this.inventory.push(newItem);
        }
        this.saveInventory();
        this.render();
        this.closeModal(this.itemModal);
    },

    handleDelete() {
        const idToDelete = parseInt(this.itemToDeleteId, 10);
        this.inventory = this.inventory.filter(item => item.id !== idToDelete);
        this.selectedItems = this.selectedItems.filter(id => id !== idToDelete);
        this.saveInventory();
        this.updateDeleteButtonState();
        this.render();
        this.closeModal(this.confirmModal);
        this.closeModal(this.itemModal);
    },

    handleTableActions(e) {
        const itemCheckbox = e.target.closest('.item-checkbox');
        if (itemCheckbox) {
            this.handleItemCheckboxChange(parseInt(itemCheckbox.dataset.id, 10), itemCheckbox.checked);
            return;
        }
        const row = e.target.closest('tr[data-id]');
        if (row) {
            const item = this.inventory.find(i => i.id == row.dataset.id);
            if (item) this.openItemForm(item);
        }
    },

    handleCardActions(e) {
        const itemCheckbox = e.target.closest('.item-checkbox');
        if (itemCheckbox) {
            this.handleItemCheckboxChange(parseInt(itemCheckbox.dataset.id, 10), itemCheckbox.checked);
            return;
        }
        const card = e.target.closest('div[data-id]');
        if (card) {
            const item = this.inventory.find(i => i.id == card.dataset.id);
            if (item) this.openItemForm(item);
        }
    },

    handleFilterChange(e) {
        const target = e && e.target;
        if (target && target.matches && target.matches('#sortBy')) {
            this.handleSortChange(e);
            return;
        }
        this.render();
    },

    handleSortChange(e) {
        const [key, direction] = e.target.value.split('_');
        this.sortConfig = { key, direction };
        this.render();
    },

    getDaysRemaining(perishableDate) {
        if (!perishableDate) return null;
        return Math.floor((new Date(perishableDate) - new Date()) / (1000 * 60 * 60 * 24));
    },

    getExpiryHtml(daysRemaining) {
        if (daysRemaining === null) return 'N/A';
        if (daysRemaining < 0) return '<span class="text-red-500 font-bold">Expired!</span>';
        if (daysRemaining <= 3) return `<span class="text-warning-text dark:text-[#FDBA74] font-bold">${daysRemaining} days left</span>`;
        return `${daysRemaining} days left`;
    },

    render() {
        this.applyFiltersAndSort();
        if (this.exportBar) {
            this.exportBar.classList.toggle('hidden', this.inventory.length === 0);
        }
        const isMobileView = window.innerWidth < 768;
        this.inventoryTableContainer.classList.toggle('hidden', isMobileView);
        this.inventoryCardsContainer.classList.toggle('hidden', !isMobileView);
        if (isMobileView) this.renderCards();
        else this.renderTable();
        this.updateEmptyState();
        this.updateSelectAllCheckboxState();
    },

    updateEmptyState() {
        const hasVisibleItems = this.filteredInventory.length > 0;
        this.noResultsDiv.classList.toggle('hidden', hasVisibleItems);
        if (!hasVisibleItems && this.noResultsTitle && this.noResultsSubtitle) {
            if (this.inventory.length === 0) {
                this.noResultsTitle.textContent = 'Your snapshot is empty. Tap the barcode icon or + to start scanning your kitchen.';
                this.noResultsSubtitle.textContent = '';
                this.noResultsSubtitle.classList.add('hidden');
            } else {
                this.noResultsTitle.textContent = 'No items match your search.';
                this.noResultsSubtitle.textContent = 'Try a different search term or clear the search box.';
                this.noResultsSubtitle.classList.remove('hidden');
            }
        }
    },

    updateSelectAllCheckboxState() {
        if (!this.selectAllCheckbox) return;
        const visibleIds = this.filteredInventory.map(item => item.id);
        this.selectAllCheckbox.checked = visibleIds.length > 0 && visibleIds.every(id => this.selectedItems.includes(id));
    },

    applyFiltersAndSort() {
        const searchTerm = (this.searchInput ? this.searchInput.value : document.getElementById('search').value).toLowerCase();
        this.filteredInventory = this.inventory.filter(item =>
            item.name.toLowerCase().includes(searchTerm)
        );

        this.filteredInventory.sort((a, b) => {
            let aVal, bVal;
            if (this.sortConfig.key === 'spoilage') {
                aVal = a.perishableDate ? new Date(a.perishableDate) : Infinity;
                bVal = b.perishableDate ? new Date(b.perishableDate) : Infinity;
            } else if (this.sortConfig.key === 'amountRemaining') {
                aVal = a.isDiscrete ? a.quantity : a.remainingRatio;
                bVal = b.isDiscrete ? b.quantity : b.remainingRatio;
            } else {
                aVal = a[this.sortConfig.key];
                bVal = b[this.sortConfig.key];
            }
            if (typeof aVal === 'string' && typeof bVal === 'string') {
                return this.sortConfig.direction === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
            }
            if (aVal > bVal) return this.sortConfig.direction === 'asc' ? 1 : -1;
            if (aVal < bVal) return this.sortConfig.direction === 'asc' ? -1 : 1;
            return 0;
        });
    },

    renderTable() {
        this.tableBody.innerHTML = '';

        this.filteredInventory.forEach(item => {
            const row = document.createElement('tr');
            row.className = 'border-b border-secondary-light dark:border-tertiary-dark hover:bg-secondary-light dark:hover:bg-tertiary-dark cursor-pointer';
            row.dataset.id = item.id;
            const isSelected = this.selectedItems.includes(item.id);
            const daysRemaining = this.getDaysRemaining(item.perishableDate);
            const expiryText = this.getExpiryHtml(daysRemaining);
            if (daysRemaining !== null && daysRemaining >= 0 && daysRemaining <= 3) {
                row.classList.add('bg-warning-bg', 'dark:bg-[#2C1810]');
            }
            row.innerHTML = `
                <td class="p-4"><input type="checkbox" class="item-checkbox h-4 w-4 text-brand-green focus:ring-brand-green border-gray-300 rounded" data-id="${item.id}" ${isSelected ? 'checked' : ''}></td>
                <td class="p-4">${item.name}</td>
                <td class="p-4">
                    ${item.isDiscrete ? `<span>${item.quantity}</span>` :
                    `<div class="flex items-center">
                        <div class="w-24 bg-gray-200 rounded-full h-2.5 dark:bg-gray-700">
                            <div class="bg-blue-600 h-2.5 rounded-full" style="width: ${item.remainingRatio * 100}%" title="${(item.remainingRatio * 100).toFixed(0)}% Remaining"></div>
                        </div>
                        <span class="text-sm ml-2">${(item.remainingRatio * 100).toFixed(0)}%</span>
                    </div>`}
                </td>
                <td class="p-4">${expiryText}</td>
                <td class="p-4 hidden-sm">${new Date(item.dateAdded).toLocaleDateString()}</td>`;
            this.tableBody.appendChild(row);
        });
    },

    renderCards() {
        this.inventoryCardList.innerHTML = '';

        this.filteredInventory.forEach(item => {
            const isSelected = this.selectedItems.includes(item.id);
            const daysRemaining = this.getDaysRemaining(item.perishableDate);
            const expiryText = this.getExpiryHtml(daysRemaining);
            const card = document.createElement('div');
            card.className = 'bg-surface-light dark:bg-surface-dark rounded-card shadow-md p-4 relative cursor-pointer';
            if (daysRemaining !== null && daysRemaining >= 0 && daysRemaining <= 3) {
                card.classList.add('bg-warning-bg', 'dark:bg-[#2C1810]');
            }
            card.dataset.id = item.id;
            card.innerHTML = `
                <div class="absolute top-2 right-2">
                    <input type="checkbox" class="item-checkbox h-4 w-4 text-brand-green focus:ring-brand-green border-gray-300 rounded" data-id="${item.id}" ${isSelected ? 'checked' : ''}>
                </div>
                <h3 class="text-lg font-semibold text-text-main dark:text-text-inv mb-1">${item.name}</h3>
                <div class="mb-2">
                    <span class="text-sm font-medium text-neutral-dark dark:text-neutral-light">Amount: </span>
                    ${item.isDiscrete ? `<span>${item.quantity} ${item.unit || ''}</span>` :
                    `<div class="flex items-center mt-1">
                        <div class="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700">
                            <div class="bg-blue-600 h-2.5 rounded-full" style="width: ${item.remainingRatio * 100}%" title="${(item.remainingRatio * 100).toFixed(0)}% Remaining"></div>
                        </div>
                        <span class="text-sm ml-2">${(item.remainingRatio * 100).toFixed(0)}%</span>
                    </div>`}
                </div>
                <p class="text-sm text-neutral-dark dark:text-neutral-light">Spoilage: ${expiryText}</p>`;
            this.inventoryCardList.appendChild(card);
        });
    },

    toggleAllCheckboxes(checked) {
        const visibleIds = this.filteredInventory.map(item => item.id);
        if (checked) {
            visibleIds.forEach(id => {
                if (!this.selectedItems.includes(id)) this.selectedItems.push(id);
            });
        } else {
            this.selectedItems = this.selectedItems.filter(id => !visibleIds.includes(id));
        }
        this.updateDeleteButtonState();
        this.render();
    },

    handleItemCheckboxChange(itemId, checked) {
        if (checked) {
            if (!this.selectedItems.includes(itemId)) this.selectedItems.push(itemId);
        } else {
            this.selectedItems = this.selectedItems.filter(id => id !== itemId);
        }
        this.updateDeleteButtonState();
        this.render();
    },

    updateDeleteButtonState() {
        this.deleteSelectedBtn.classList.toggle('hidden', this.selectedItems.length < 1);
    },

    openConfirmDeleteSelectedModal() {
        if (this.selectedItems.length > 0) {
            this.resetConfirmModal();
            this.confirmModalTitle.textContent = `Delete ${this.selectedItems.length} Items`;
            this.confirmModalBody.textContent = `Are you sure you want to delete ${this.selectedItems.length} selected items? This action cannot be undone.`;
            this.confirmDeleteBtn.onclick = () => this.deleteSelectedItems();
            this.openModal(this.confirmModal);
        }
    },

    deleteSelectedItems() {
        this.inventory = this.inventory.filter(item => !this.selectedItems.includes(item.id));
        this.selectedItems = [];
        this.saveInventory();
        this.render();
        this.closeModal(this.confirmModal);
        this.updateDeleteButtonState();
        this.selectAllCheckbox.checked = false;
    },

    openConfirmClearAllModal() {
        this.resetConfirmModal();
        this.confirmModalTitle.textContent = 'Clear Snapshot';
        this.confirmModalBody.textContent = 'Are you sure you want to remove all items from your snapshot? This action cannot be undone.';
        this.confirmDeleteBtn.textContent = 'Clear All';
        this.confirmDeleteBtn.onclick = () => this.clearAllInventory();
        this.openModal(this.confirmModal);
    },

    clearAllInventory() {
        this.inventory = [];
        this.selectedItems = [];
        this.saveInventory();
        this.render();
        this.closeModal(this.confirmModal);
        this.updateDeleteButtonState();
        if (this.selectAllCheckbox) this.selectAllCheckbox.checked = false;
    },

    toggleAllCardsCheckboxes(forceChecked = null) {
        const visibleIds = this.filteredInventory.map(item => item.id);
        const allSelected = visibleIds.length > 0 && visibleIds.every(id => this.selectedItems.includes(id));
        const targetCheckedState = (forceChecked !== null) ? forceChecked : !allSelected;
        this.toggleAllCheckboxes(targetCheckedState);
    },

    clearAllSelections() {
        this.selectedItems = [];
        document.querySelectorAll('.item-checkbox').forEach(checkbox => {
            checkbox.checked = false;
        });
        this.updateDeleteButtonState();
        this.render();
    },

    showSelectAllConfirmation() {
        this.resetConfirmModal();
        this.confirmModalTitle.textContent = 'Select All Items';
        this.confirmModalBody.textContent = 'Do you want to select all visible items?';
        this.confirmDeleteBtn.textContent = 'Yes, Select All';
        this.confirmDeleteBtn.onclick = () => {
            this.toggleAllCardsCheckboxes(true);
            this.closeModal(this.confirmModal);
        };
        this.confirmCancelBtn.onclick = () => {
            this.closeModal(this.confirmModal);
        };
        this.openModal(this.confirmModal);
    },

    showClearSelectionOptions(itemId) {
        this.resetConfirmModal();
        this.confirmModalTitle.textContent = 'Selection Options';
        this.confirmModalBody.innerHTML = 'What would you like to do with the selected items?';
        this.confirmDeleteBtn.textContent = 'Clear All Selections';
        this.confirmDeleteBtn.onclick = () => {
            this.clearAllSelections();
            this.closeModal(this.confirmModal);
        };
        const deselectThisBtn = document.createElement('button');
        deselectThisBtn.id = 'deselectThisBtn';
        deselectThisBtn.className = 'py-2 px-4 rounded-pill bg-gray-200 dark:bg-[#1F2E28] text-gray-700 dark:text-gray-300';
        deselectThisBtn.textContent = 'Deselect This Item';
        deselectThisBtn.onclick = () => {
            this.handleItemCheckboxChange(itemId, false);
            this.closeModal(this.confirmModal);
        };
        this.confirmCancelBtn.parentNode.insertBefore(deselectThisBtn, this.confirmCancelBtn);
        this.confirmCancelBtn.onclick = () => {
            this.closeModal(this.confirmModal);
        };
        this.openModal(this.confirmModal);
    },

    generatePromptText() {
        const todayStr = new Date().toISOString().split('T')[0];
        const header = `Kitchen Inventory Snapshot (${todayStr})`;
        if (this.inventory.length === 0) return header;

        const lines = this.inventory.map(item => {
            const name = (item.name || '').trim().replace(/\s+/g, ' ');
            const unit = (item.unit || '').trim();
            const isGenericUnit = !unit || /^units?$/i.test(unit);
            const qty = item.quantity;

            let amount;
            if (item.isDiscrete) {
                amount = isGenericUnit
                    ? `${qty} ${qty === 1 ? 'unit' : 'units'}`
                    : `${qty} ${unit}`;
            } else {
                const pct = Math.round((item.remainingRatio ?? 1) * 100);
                if (qty === 1 && isGenericUnit) {
                    amount = pct === 100 ? 'Full' : `${pct}%`;
                } else if (isGenericUnit) {
                    amount = `${pct}% of ${qty}`;
                } else {
                    amount = `${pct}% of ${qty} ${unit}`;
                }
            }

            const daysRemaining = this.getDaysRemaining(item.perishableDate);
            const dateStr = item.perishableDate ? item.perishableDate.split('T')[0] : '';
            let expiryStatus = 'No expiration date';
            if (daysRemaining !== null) {
                if (daysRemaining < 0) expiryStatus = `Expired (${dateStr})`;
                else if (daysRemaining === 0) expiryStatus = `Expires today (${dateStr})`;
                else if (daysRemaining === 1) expiryStatus = `Expires in 1 day (${dateStr})`;
                else expiryStatus = `Expires in ${daysRemaining} days (${dateStr})`;
            }

            return `- ${name} | ${amount} | ${expiryStatus}`;
        });

        return `${header}\n${lines.join('\n')}`;
    },

    async copyAsPrompt() {
        const text = this.generatePromptText();
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(text);
            } else {
                const textarea = document.createElement('textarea');
                textarea.value = text;
                textarea.setAttribute('readonly', '');
                textarea.style.position = 'fixed';
                textarea.style.opacity = '0';
                document.body.appendChild(textarea);
                textarea.select();
                document.execCommand('copy');
                document.body.removeChild(textarea);
            }
            if (this.copyPromptBtnLabel) {
                const originalText = 'Copy as AI Prompt';
                this.copyPromptBtnLabel.textContent = 'Copied!';
                setTimeout(() => {
                    if (this.copyPromptBtnLabel) this.copyPromptBtnLabel.textContent = originalText;
                }, 2000);
            }
        } catch (err) {
            console.error('Failed to copy prompt:', err);
        }
    },

    escapeCsvField(value) {
        const str = value === null || value === undefined ? '' : String(value);
        if (/[",\r\n]/.test(str)) {
            return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
    },

    generateCsv() {
        const headers = ['Name', 'Type', 'Quantity', 'Unit', 'Remaining %', 'Expiration Date', 'Days Remaining', 'Status', 'Barcode'];
        const rows = this.inventory.map(item => {
            const type = item.isDiscrete ? 'Discrete' : 'Continuous';
            const remainingPct = item.isDiscrete ? 100 : Math.round((item.remainingRatio ?? 1) * 100);
            const expirationDate = item.perishableDate ? item.perishableDate.split('T')[0] : '';
            const daysRemaining = this.getDaysRemaining(item.perishableDate);
            let status = 'No date';
            if (daysRemaining !== null) {
                if (daysRemaining < 0) status = 'Expired';
                else if (daysRemaining <= 3) status = 'Expiring Soon';
                else status = 'Fresh';
            }
            return [
                item.name,
                type,
                item.quantity,
                item.isDiscrete ? '' : (item.unit || ''),
                remainingPct,
                expirationDate,
                daysRemaining === null ? '' : daysRemaining,
                status,
                item.barcode || ''
            ].map(field => this.escapeCsvField(field)).join(',');
        });
        return [headers.join(','), ...rows].join('\n');
    },

    exportCsv() {
        const csv = this.generateCsv();
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const dateStamp = new Date().toISOString().split('T')[0];
        const link = document.createElement('a');
        link.href = url;
        link.download = `inhand-snapshot-${dateStamp}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    },

    openInteractionModal(items, barcode) {
        this.interactionList.innerHTML = '';
        items.forEach(item => {
            const daysRemaining = item.perishableDate ? Math.floor((new Date(item.perishableDate) - new Date()) / (1000 * 60 * 60 * 24)) : null;
            let expiryText = daysRemaining !== null ? (daysRemaining < 0 ? '<span class="text-red-500 font-bold">Expired!</span>' : (daysRemaining <= 3 ? `<span class="text-orange-500 font-bold">${daysRemaining} days left</span>` : `${daysRemaining} days left`)) : 'N/A';
            const itemElement = document.createElement('div');
            itemElement.className = 'p-3 bg-white dark:bg-tertiary-dark rounded-lg flex justify-between items-center';
            itemElement.innerHTML = `
                <div>
                    <p class="font-semibold">${item.name}</p>
                    <p class="text-sm text-gray-500 dark:text-gray-400">Spoilage: ${expiryText}</p>
                    <p class="text-sm text-gray-500 dark:text-gray-400">Modified: ${new Date(item.lastModified).toLocaleString()}</p>
                </div>
                <div class="flex space-x-2">
                    <button class="edit-item-btn p-2 text-blue-600 hover:text-blue-800" data-id="${item.id}" title="Edit">Edit</button>
                    <button class="delete-item-btn p-2 text-red-600 hover:text-red-800" data-id="${item.id}" title="Delete">Delete</button>
                </div>`;
            this.interactionList.appendChild(itemElement);
        });
        this.interactionAddNewBtn.dataset.barcode = barcode;
        this.openModal(this.interactionModal);
    },

    handleInteraction(e) {
        const editBtn = e.target.closest('.edit-item-btn');
        if (editBtn) this.editItem(parseInt(editBtn.dataset.id, 10));
        const deleteBtn = e.target.closest('.delete-item-btn');
        if (deleteBtn) this.deleteItem(parseInt(deleteBtn.dataset.id, 10));
    },

    deleteItem(id) {
        this.inventory = this.inventory.filter(item => item.id !== id);
        this.selectedItems = this.selectedItems.filter(selectedId => selectedId !== id);
        this.saveInventory();
        this.updateDeleteButtonState();
        this.render();
        this.closeModal(this.interactionModal);
    },

    editItem(id) {
        const item = this.inventory.find(i => i.id === id);
        if (item) {
            this.closeModal(this.interactionModal);
            this.openItemForm(item);
        }
    },

    addNewItemFromInteraction() {
        const barcode = this.interactionAddNewBtn.dataset.barcode;
        this.closeModal(this.interactionModal);
        window.barcodeScannerApp.fetchAndOpenForm(barcode);
    }
};

export const barcodeScannerApp = {
    inventoryApp: null,
    codeReader: null,
    isTorchOn: false,
    videoTrack: null,

    init(inventoryApp) {
        this.inventoryApp = inventoryApp;
        if (typeof ZXing !== 'undefined') {
            const hints = new Map();
            const formats = [ZXing.BarcodeFormat.EAN_13, ZXing.BarcodeFormat.UPC_A, ZXing.BarcodeFormat.EAN_8, ZXing.BarcodeFormat.UPC_E, ZXing.BarcodeFormat.CODE_128];
            hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, formats);
            this.codeReader = new ZXing.BrowserMultiFormatReader(hints);
        }
    },

    async startScan() {
        const videoElement = document.getElementById('barcodeVideo');
        const modal = document.getElementById('barcodeScanModal');
        const statusEl = document.getElementById('barcodeStatus');

        this.inventoryApp.openModal(modal);
        statusEl.textContent = 'Requesting camera access...';

        if (!this.codeReader) {
            statusEl.textContent = 'Barcode scanner failed to load. Please refresh the page and try again.';
            this.inventoryApp.toggleFlashlightBtn.classList.add('hidden');
            return;
        }

        const isSecure = window.isSecureContext !== false;
        const hasMediaDevices = typeof navigator !== 'undefined' && navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function';
        if (!isSecure || !hasMediaDevices) {
            statusEl.textContent = 'Camera access requires HTTPS (or localhost). Please open this app over HTTPS to scan barcodes.';
            this.inventoryApp.toggleFlashlightBtn.classList.add('hidden');
            return;
        }

        try {
            videoElement.addEventListener('loadedmetadata', () => {
                if (videoElement.srcObject) {
                    const track = videoElement.srcObject.getVideoTracks()[0];
                    if (track) {
                        this.videoTrack = track;
                        const capabilities = typeof track.getCapabilities === 'function' ? track.getCapabilities() : {};
                        if (capabilities.torch) {
                            this.inventoryApp.toggleFlashlightBtn.classList.remove('hidden');
                            this.inventoryApp.toggleFlashlightBtn.classList.remove('bg-yellow-500');
                            this.inventoryApp.toggleFlashlightBtn.classList.add('bg-gray-500');
                        } else {
                            this.inventoryApp.toggleFlashlightBtn.classList.add('hidden');
                        }
                    } else {
                        this.inventoryApp.toggleFlashlightBtn.classList.add('hidden');
                    }
                } else {
                    this.inventoryApp.toggleFlashlightBtn.classList.add('hidden');
                }
                if (statusEl.textContent === 'Requesting camera access...' || statusEl.textContent.includes('Camera access denied')) {
                    statusEl.textContent = 'Searching for barcode...';
                }
            }, { once: true });

            await this.codeReader.decodeFromVideoDevice(undefined, videoElement, (result, err) => {
                if (result) {
                    statusEl.textContent = `Found barcode: ${result.getText()}`;
                    this.playScanSuccessSound();
                    this.fetchData(result.getText());
                    this.stopScan();
                }
                if (err && !(err instanceof ZXing.NotFoundException)) {
                    console.error(err);
                    statusEl.textContent = `Error: ${err}`;
                }
            });
            statusEl.textContent = 'Searching for barcode...';
        } catch (err) {
            console.error('Camera Error:', err);
            const errorName = err && err.name ? err.name : '';
            if (errorName === 'NotAllowedError' || errorName === 'PermissionDeniedError') {
                statusEl.textContent = 'Camera permission denied. Please allow camera access in your browser settings and try again.';
            } else if (errorName === 'NotFoundError' || errorName === 'DevicesNotFoundError') {
                statusEl.textContent = 'No camera was found on this device.';
            } else if (errorName === 'NotReadableError' || errorName === 'TrackStartError') {
                statusEl.textContent = 'Camera is currently in use by another app. Close it and try again.';
            } else if (errorName === 'SecurityError') {
                statusEl.textContent = 'Camera access requires HTTPS (or localhost). Please open this app over HTTPS to scan barcodes.';
            } else {
                statusEl.textContent = 'Camera access denied or not available. Ensure you are on HTTPS and have granted camera permission.';
            }
            this.inventoryApp.toggleFlashlightBtn.classList.add('hidden');
        }
    },

    stopScan() {
        if (this.codeReader) {
            this.codeReader.reset();
        }
        this.inventoryApp.closeModal(document.getElementById('barcodeScanModal'));
        if (this.isTorchOn && this.videoTrack) {
            this.videoTrack.applyConstraints({ advanced: [{ torch: false }] });
            this.isTorchOn = false;
        }
        this.inventoryApp.toggleFlashlightBtn.classList.add('hidden');
        this.videoTrack = null;
    },

    async toggleFlashlight() {
        if (!this.videoTrack) return;
        this.isTorchOn = !this.isTorchOn;
        try {
            await this.videoTrack.applyConstraints({ advanced: [{ torch: this.isTorchOn }] });
            this.inventoryApp.toggleFlashlightBtn.classList.toggle('bg-yellow-500', this.isTorchOn);
            this.inventoryApp.toggleFlashlightBtn.classList.toggle('bg-gray-500', !this.isTorchOn);
        } catch (error) {
            console.error('Error setting torch:', error);
            this.isTorchOn = !this.isTorchOn;
        }
    },

    async fetchData(barcode) {
        const statusEl = document.getElementById('barcodeStatus');
        statusEl.textContent = `Checking inventory for ${barcode}...`;
        const matchingItems = this.inventoryApp.inventory.filter(item => item.barcode === barcode);
        if (matchingItems.length > 0) {
            this.inventoryApp.openInteractionModal(matchingItems, barcode);
            this.stopScan();
        } else {
            this.fetchAndOpenForm(barcode);
        }
    },

    playScanSuccessSound() {
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
            gainNode.gain.setValueAtTime(0, audioContext.currentTime);
            gainNode.gain.linearRampToValueAtTime(0.1, audioContext.currentTime + 0.01);
            gainNode.gain.linearRampToValueAtTime(0, audioContext.currentTime + 0.15);
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.15);
        } catch (e) {
            console.warn('Web Audio API not supported or failed to play sound:', e);
        }
    },

    async fetchAndOpenForm(barcode) {
        const statusEl = document.getElementById('barcodeStatus');
        statusEl.textContent = `Fetching data for ${barcode}...`;
        const apiUrl = `https://world.openfoodfacts.net/api/v2/product/${barcode}?fields=product_name,quantity,image_front_url,image_small_url,url`;

        try {
            const response = await fetch(apiUrl);
            const data = await response.json();
            if (data.status === 1 && data.product && data.product.product_name) {
                const rawQuantity = data.product.quantity || '';
                let parsedQuantity = { quantity: 1, unit: 'units' };
                const match = rawQuantity.match(/(\d+)\s*([a-zA-Z]+)/);
                if (match) {
                    parsedQuantity.quantity = parseInt(match[1], 10);
                    parsedQuantity.unit = match[2];
                } else {
                    const numMatch = rawQuantity.match(/(\d+)/);
                    if (numMatch) parsedQuantity.quantity = parseInt(numMatch[1], 10);
                    else if (rawQuantity.length > 0) {
                        parsedQuantity.quantity = 1;
                        parsedQuantity.unit = rawQuantity;
                    }
                }
                this.inventoryApp.openItemForm();
                document.getElementById('itemBarcode').value = barcode;
                document.getElementById('itemName').value = data.product.product_name || '';
                document.getElementById('itemQuantityNumeric').value = parsedQuantity.quantity;
                document.getElementById('itemUnit').value = parsedQuantity.unit;
                document.getElementById('itemImage').src = data.product.image_small_url || '';
                if (data.product.image_small_url) document.getElementById('itemImage').classList.remove('hidden');
                document.getElementById('itemUrl').value = data.product.url || '';
                const date = new Date();
                date.setDate(date.getDate() + 7);
                document.getElementById('perishableDateInput').valueAsDate = date;
            } else {
                alert(`Product not found for barcode: ${barcode}`);
            }
        } catch (err) {
            console.error('API Error:', err);
            alert('Failed to fetch product data.');
        }
        this.stopScan();
    }
};

if (typeof window !== 'undefined') {
    window.inventoryApp = inventoryApp;
    window.barcodeScannerApp = barcodeScannerApp;
    document.addEventListener('DOMContentLoaded', () => {
        inventoryApp.init();
    });
}