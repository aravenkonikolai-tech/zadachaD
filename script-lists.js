'use strict';

// ==================== СПИСКИ (ТАБЛИЧНЫЙ ФОРМАТ) ====================
let listIdCounterLocal = 0;
let listColumnIdCounter = 0;
let listRowIdCounter = 0;

// Типы колонок
const LIST_COLUMN_TYPES = {
    TEXT: 'text',
    SELECTION: 'selection',
    DATE: 'date',
    NUMBER: 'number'
};

// ==================== ХРАНЕНИЕ ДАННЫХ ====================
function getAllListsData() {
    try {
        const data = localStorage.getItem('kanbanLists');
        if (!data) return {};
        
        const lists = JSON.parse(data);
        return typeof lists === 'object' && lists !== null ? lists : {};
    } catch (e) {
        console.error('Ошибка загрузки списков:', e);
        return {};
    }
}

function saveAllListsData(lists) {
    try {
        localStorage.setItem('kanbanLists', JSON.stringify(lists));
    } catch (e) {
        console.error('Ошибка сохранения списков:', e);
    }
}

function getListDataById(listId) {
    try {
        const lists = getAllListsData();
        return lists[listId] || null;
    } catch (e) {
        console.error('Ошибка получения данных списка:', e);
        return null;
    }
}

function saveListDataById(listId, data) {
    try {
        const lists = getAllListsData();
        lists[listId] = data;
        saveAllListsData(lists);
    } catch (e) {
        console.error('Ошибка сохранения данных списка:', e);
    }
}

function deleteListDataById(listId) {
    try {
        const lists = getAllListsData();
        delete lists[listId];
        saveAllListsData(lists);
    } catch (e) {
        console.error('Ошибка удаления списка:', e);
    }
}

// ==================== ГЕНЕРАЦИЯ ID ====================
function generateListIdLocal() {
    const id = 'list-' + (++listIdCounterLocal);
    saveListIdCounterLocal();
    return id;
}

function generateListColumnId() {
    const id = 'list-col-' + (++listColumnIdCounter);
    saveListColumnIdCounter();
    return id;
}

function generateListRowId() {
    const id = 'list-row-' + (++listRowIdCounter);
    saveListRowIdCounter();
    return id;
}

function saveListIdCounterLocal() {
    try {
        const counters = JSON.parse(localStorage.getItem('kanbanListCounters') || '{}');
        counters.listIdCounter = listIdCounterLocal;
        localStorage.setItem('kanbanListCounters', JSON.stringify(counters));
    } catch (e) {
        console.error('Ошибка сохранения счетчика списков:', e);
    }
}

function saveListColumnIdCounter() {
    try {
        const counters = JSON.parse(localStorage.getItem('kanbanListCounters') || '{}');
        counters.listColumnIdCounter = listColumnIdCounter;
        localStorage.setItem('kanbanListCounters', JSON.stringify(counters));
    } catch (e) {
        console.error('Ошибка сохранения счетчика колонок списков:', e);
    }
}

function saveListRowIdCounter() {
    try {
        const counters = JSON.parse(localStorage.getItem('kanbanListCounters') || '{}');
        counters.listRowIdCounter = listRowIdCounter;
        localStorage.setItem('kanbanListCounters', JSON.stringify(counters));
    } catch (e) {
        console.error('Ошибка сохранения счетчика строк списков:', e);
    }
}

function initializeListCountersLocal() {
    try {
        const counters = JSON.parse(localStorage.getItem('kanbanListCounters') || '{}');
        listIdCounterLocal = counters.listIdCounter || 0;
        listColumnIdCounter = counters.listColumnIdCounter || 0;
        listRowIdCounter = counters.listRowIdCounter || 0;
    } catch (e) {
        console.error('Ошибка инициализации счетчиков списков:', e);
    }
}

// ==================== СОЗДАНИЕ СПИСКА ====================
function createListLocal(name) {
    try {
        const listId = generateListIdLocal();
        const listData = {
            id: listId,
            name: name,
            columns: [
                {
                    id: generateListColumnId(),
                    name: 'Наименование',
                    type: LIST_COLUMN_TYPES.TEXT,
                    width: 'auto',
                    order: 0
                }
            ],
            rows: [],
            filters: {},
            created: Date.now()
        };
        
        saveListDataById(listId, listData);
        createListItemLocal(listId, name);
        openListLocal(listId);
        
        return listId;
    } catch (e) {
        console.error('Ошибка создания списка:', e);
        showNotification('Ошибка создания списка', 'error');
        return null;
    }
}

// ==================== ЭЛЕМЕНТЫ ИНТЕРФЕЙСА ====================
function createListItemLocal(listId, name) {
    try {
        const boardList = document.getElementById('boards-list');
        if (!boardList) return null;
        
        const li = document.createElement('li');
        li.dataset.id = listId;
        li.dataset.type = 'list';
        li.draggable = true;
        
        const listItem = document.createElement('div');
        listItem.className = 'board-item';
        
        const listName = document.createElement('span');
        listName.className = 'board-name';
        listName.textContent = `📋 ${escapeHtml(name)}`;
        
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'board-delete-btn';
        deleteBtn.title = 'Удалить список';
        
        const deleteIcon = document.createElement('i');
        deleteIcon.className = 'fas fa-trash';
        deleteBtn.appendChild(deleteIcon);
        
        listItem.appendChild(listName);
        listItem.appendChild(deleteBtn);
        li.appendChild(listItem);
        
        listName.addEventListener('click', () => {
            const deadlinesBtn = document.getElementById('deadlines-btn');
            if (deadlinesBtn) {
                deadlinesBtn.classList.remove('active');
            }
            window.isDeadlinesViewActive = false;
            openListLocal(listId);
        });
        
        deleteBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            e.preventDefault();
            
            const listData = getListDataById(listId);
            if (!listData) return;
            
            if (confirm(`Удалить список "${listData.name}"?`)) {
                const folders = JSON.parse(localStorage.getItem('kanbanFolders') || '{}');
                Object.keys(folders).forEach(folderId => {
                    const folder = folders[folderId];
                    if (folder && folder.listIds && folder.listIds.includes(listId)) {
                        removeListFromFolderLocal(listId, folderId);
                    }
                });
                
                deleteListDataById(listId);
                li.remove();
                
                if (window.currentBoardId === listId) {
                    const lists = getAllListsData();
                    const listIds = Object.keys(lists);
                    if (listIds.length > 0) {
                        openListLocal(listIds[0]);
                    } else {
                        window.showWelcomeScreen();
                    }
                }
            }
        });
        
        setupListDragAndDropLocal(li, listId);
        boardList.appendChild(li);
        return li;
    } catch (e) {
        console.error('Ошибка создания элемента списка:', e);
        return null;
    }
}

function setupListDragAndDropLocal(element, listId) {
    if (!element) return;
    
    element.addEventListener('dragstart', function(e) {
        e.dataTransfer.setData('text/plain', `list:${listId}`);
        e.dataTransfer.effectAllowed = 'move';
    });
}

// ==================== ОТКРЫТИЕ СПИСКА ====================
function openListLocal(listId) {
    try {
        const listData = getListDataById(listId);
        if (!listData) {
            window.showWelcomeScreen();
            return;
        }
        
        window.currentBoardId = listId;
        window.isDeadlinesViewActive = false;
        
        const boardTitleElement = document.getElementById('board-title');
        const boardContainer = document.getElementById('board');
        
        if (!boardTitleElement || !boardContainer) return;
        
        boardTitleElement.textContent = listData.name;
        boardContainer.innerHTML = '';
        
        // Скрываем кнопку добавления колонки (для обычных досок)
        const addColumnBtn = document.getElementById('add-column-btn');
        if (addColumnBtn) {
            addColumnBtn.style.display = 'none';
        }
        
        const listContainer = createListContainerLocal(listData);
        boardContainer.appendChild(listContainer);
        
        // Обновляем активный элемент в сайдбаре
        document.querySelectorAll('#boards-list li').forEach(li => {
            li.classList.remove('active');
            if (li.dataset.id === listId && li.dataset.type === 'list') {
                li.classList.add('active');
            }
        });
        
        // Деактивируем кнопку сроков
        const deadlinesBtn = document.getElementById('deadlines-btn');
        if (deadlinesBtn) {
            deadlinesBtn.classList.remove('active');
        }
        
        // Автонастройка ширины колонок после рендеринга
        setTimeout(() => {
            autoAdjustColumnWidths(listId);
        }, 200);
        
    } catch (e) {
        console.error('Ошибка открытия списка:', e);
        showNotification('Ошибка загрузки списка', 'error');
    }
}

function createListContainerLocal(listData) {
    try {
        const container = document.createElement('div');
        container.className = 'list-container';
        container.dataset.id = listData.id;
        
        // Панель инструментов (скрыта, т.к. кнопки в таблице)
        const toolbar = document.createElement('div');
        toolbar.className = 'list-toolbar';
        toolbar.style.display = 'none';
        container.appendChild(toolbar);
        
        // Контейнер таблицы
        const tableContainer = document.createElement('div');
        tableContainer.className = 'table-container';
        tableContainer.style.overflowX = 'auto';
        
        // Таблица
        const table = createListTableLocal(listData);
        tableContainer.appendChild(table);
        
        container.appendChild(tableContainer);
        
        return container;
    } catch (e) {
        console.error('Ошибка создания контейнера списка:', e);
        return document.createElement('div');
    }
}

function createListTableLocal(listData) {
    try {
        const table = document.createElement('table');
        table.className = 'list-table';
        table.style.tableLayout = 'auto';
        table.style.width = '100%';
        
        // Заголовок таблицы
        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');
        
        // Колонка для номеров строк
        const rowNumberHeader = document.createElement('th');
        rowNumberHeader.className = 'row-number-header';
        rowNumberHeader.textContent = '#';
        rowNumberHeader.style.width = '40px';
        rowNumberHeader.style.minWidth = '40px';
        rowNumberHeader.style.maxWidth = '40px';
        rowNumberHeader.style.textAlign = 'center';
        headerRow.appendChild(rowNumberHeader);
        
        // Заголовки колонок
        listData.columns.sort((a, b) => a.order - b.order).forEach(column => {
            const th = createColumnHeaderLocal(column, listData.id);
            headerRow.appendChild(th);
        });
        
        // Кнопка добавления колонки в заголовке таблицы
        const addColumnHeader = document.createElement('th');
        addColumnHeader.className = 'add-column-header';
        addColumnHeader.style.width = '40px';
        addColumnHeader.style.minWidth = '40px';
        addColumnHeader.style.maxWidth = '40px';
        addColumnHeader.style.cursor = 'pointer';
        addColumnHeader.style.textAlign = 'center';
        addColumnHeader.style.background = 'var(--accent-color)';
        addColumnHeader.style.color = 'white';
        addColumnHeader.title = 'Добавить колонку';
        addColumnHeader.innerHTML = '<i class="fas fa-plus"></i>';
        
        addColumnHeader.addEventListener('click', (e) => {
            e.stopPropagation();
            addColumnToListLocal(listData.id);
        });
        
        addColumnHeader.addEventListener('mouseenter', function() {
            this.style.background = 'var(--accent-hover)';
        });
        
        addColumnHeader.addEventListener('mouseleave', function() {
            this.style.background = 'var(--accent-color)';
        });
        
        headerRow.appendChild(addColumnHeader);
        
        // Колонка для действий
        const actionsHeader = document.createElement('th');
        actionsHeader.className = 'actions-header';
        actionsHeader.style.width = '60px';
        actionsHeader.style.minWidth = '60px';
        actionsHeader.style.maxWidth = '60px';
        actionsHeader.style.textAlign = 'center';
        headerRow.appendChild(actionsHeader);
        
        thead.appendChild(headerRow);
        table.appendChild(thead);
        
        // Тело таблицы
        const tbody = document.createElement('tbody');
        
        if (listData.rows.length === 0) {
            // Если нет строк, добавляем одну пустую для кнопки добавления
            const emptyRow = document.createElement('tr');
            const emptyCell = document.createElement('td');
            emptyCell.colSpan = listData.columns.length + 3;
            emptyCell.style.textAlign = 'center';
            emptyCell.style.padding = '40px';
            emptyCell.textContent = 'Нет данных. Добавьте строку.';
            emptyRow.appendChild(emptyCell);
            tbody.appendChild(emptyRow);
        } else {
            listData.rows.forEach((row, index) => {
                const tr = createTableRowLocal(row, listData.columns, listData.id, index + 1);
                tbody.appendChild(tr);
            });
        }
        
        // Строка с кнопкой добавления строки
        const addRowTr = document.createElement('tr');
        addRowTr.className = 'add-row-row';
        
        const addRowCell = document.createElement('td');
        addRowCell.colSpan = listData.columns.length + 3;
        addRowCell.style.textAlign = 'center';
        addRowCell.style.padding = '10px';
        addRowCell.style.cursor = 'pointer';
        addRowCell.style.background = 'var(--sidebar-bg)';
        
        const addRowBtn = document.createElement('button');
        addRowBtn.className = 'add-row-button';
        addRowBtn.innerHTML = '<i class="fas fa-plus"></i> Добавить строку';
        addRowBtn.style.padding = '8px 16px';
        addRowBtn.style.background = 'var(--accent-color)';
        addRowBtn.style.color = 'white';
        addRowBtn.style.border = 'none';
        addRowBtn.style.borderRadius = '4px';
        addRowBtn.style.cursor = 'pointer';
        addRowBtn.style.fontWeight = 'bold';
        
        addRowBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            addRowToListLocal(listData.id);
        });
        
        addRowBtn.addEventListener('mouseenter', function() {
            this.style.background = 'var(--accent-hover)';
        });
        
        addRowBtn.addEventListener('mouseleave', function() {
            this.style.background = 'var(--accent-color)';
        });
        
        addRowCell.appendChild(addRowBtn);
        addRowTr.appendChild(addRowCell);
        tbody.appendChild(addRowTr);
        
        table.appendChild(tbody);
        
        return table;
    } catch (e) {
        console.error('Ошибка создания таблицы:', e);
        return document.createElement('table');
    }
}

function createColumnHeaderLocal(column, listId) {
    try {
        const th = document.createElement('th');
        th.dataset.columnId = column.id;
        th.style.minWidth = '50px';
        th.style.maxWidth = '300px';
        th.style.overflow = 'hidden';
        th.style.textOverflow = 'ellipsis';
        th.style.whiteSpace = 'nowrap';
        th.style.position = 'relative';
        
        const headerContent = document.createElement('div');
        headerContent.className = 'column-header-content';
        headerContent.style.display = 'flex';
        headerContent.style.justifyContent = 'space-between';
        headerContent.style.alignItems = 'center';
        headerContent.style.width = '100%';
        headerContent.style.padding = '0 4px';
        
        const nameSpan = document.createElement('span');
        nameSpan.className = 'column-name editable';
        nameSpan.textContent = column.name || 'Новая колонка';
        nameSpan.title = column.name || 'Новая колонка';
        nameSpan.style.flex = '1';
        nameSpan.style.overflow = 'hidden';
        nameSpan.style.textOverflow = 'ellipsis';
        nameSpan.style.whiteSpace = 'nowrap';
        nameSpan.style.cursor = 'pointer';
        
        const settingsBtn = document.createElement('button');
        settingsBtn.className = 'column-settings-btn';
        settingsBtn.innerHTML = '<i class="fas fa-cog"></i>';
        settingsBtn.title = 'Настройки колонки';
        settingsBtn.style.background = 'none';
        settingsBtn.style.border = 'none';
        settingsBtn.style.cursor = 'pointer';
        settingsBtn.style.color = 'var(--text-color)';
        settingsBtn.style.padding = '2px 4px';
        settingsBtn.style.marginLeft = '4px';
        settingsBtn.style.opacity = '0.6';
        
        settingsBtn.addEventListener('mouseenter', function() {
            this.style.opacity = '1';
        });
        
        settingsBtn.addEventListener('mouseleave', function() {
            this.style.opacity = '0.6';
        });
        
        headerContent.appendChild(nameSpan);
        headerContent.appendChild(settingsBtn);
        th.appendChild(headerContent);
        
        // Редактирование названия
        nameSpan.addEventListener('click', (e) => {
            e.stopPropagation();
            editColumnNameLocal(column.id, listId, nameSpan);
        });
        
        // Настройки колонки
        settingsBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openColumnSettingsLocal(column, listId);
        });
        
        return th;
    } catch (e) {
        console.error('Ошибка создания заголовка колонки:', e);
        return document.createElement('th');
    }
}

function createTableRowLocal(row, columns, listId, rowNumber) {
    try {
        const tr = document.createElement('tr');
        tr.dataset.rowId = row.id;
        tr.style.height = '40px';
        
        // Номер строки
        const rowNumberCell = document.createElement('td');
        rowNumberCell.className = 'row-number';
        rowNumberCell.textContent = rowNumber;
        rowNumberCell.style.width = '40px';
        rowNumberCell.style.minWidth = '40px';
        rowNumberCell.style.maxWidth = '40px';
        rowNumberCell.style.textAlign = 'center';
        rowNumberCell.style.fontWeight = 'bold';
        tr.appendChild(rowNumberCell);
        
        // Ячейки данных
        columns.sort((a, b) => a.order - b.order).forEach(column => {
            const cell = createTableCellLocal(row.id, column, listId);
            tr.appendChild(cell);
        });
        
        // Пустая ячейка для выравнивания с кнопкой добавления колонки
        const addColumnCell = document.createElement('td');
        addColumnCell.style.width = '40px';
        addColumnCell.style.minWidth = '40px';
        addColumnCell.style.maxWidth = '40px';
        tr.appendChild(addColumnCell);
        
        // Ячейка действий
        const actionsCell = document.createElement('td');
        actionsCell.className = 'row-actions';
        actionsCell.style.width = '60px';
        actionsCell.style.minWidth = '60px';
        actionsCell.style.maxWidth = '60px';
        actionsCell.style.textAlign = 'center';
        
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'row-delete-btn';
        deleteBtn.innerHTML = '<i class="fas fa-trash"></i>';
        deleteBtn.title = 'Удалить строку';
        deleteBtn.style.background = 'none';
        deleteBtn.style.border = 'none';
        deleteBtn.style.cursor = 'pointer';
        deleteBtn.style.color = 'var(--text-color)';
        deleteBtn.style.padding = '4px 8px';
        deleteBtn.style.borderRadius = '3px';
        
        deleteBtn.addEventListener('mouseenter', function() {
            this.style.background = 'var(--danger-color)';
            this.style.color = 'white';
        });
        
        deleteBtn.addEventListener('mouseleave', function() {
            this.style.background = 'none';
            this.style.color = 'var(--text-color)';
        });
        
        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            deleteRowLocal(listId, row.id);
        });
        
        actionsCell.appendChild(deleteBtn);
        tr.appendChild(actionsCell);
        
        return tr;
    } catch (e) {
        console.error('Ошибка создания строки таблицы:', e);
        return document.createElement('tr');
    }
}

function createTableCellLocal(rowId, column, listId) {
    try {
        const td = document.createElement('td');
        td.dataset.columnId = column.id;
        td.dataset.rowId = rowId;
        td.style.minWidth = '50px';
        td.style.maxWidth = '300px';
        td.style.overflow = 'hidden';
        td.style.padding = '4px';
        td.style.verticalAlign = 'middle';
        
        const listData = getListDataById(listId);
        if (!listData) return td;
        
        const row = listData.rows.find(r => r.id === rowId);
        if (!row) return td;
        
        const cellValue = row.data[column.id] || '';
        
        // Контейнер для содержимого ячейки
        const cellContainer = document.createElement('div');
        cellContainer.style.width = '100%';
        cellContainer.style.minHeight = '32px';
        cellContainer.style.display = 'flex';
        cellContainer.style.alignItems = 'center';
        cellContainer.style.padding = '2px 4px';
        cellContainer.style.boxSizing = 'border-box';
        
        switch (column.type) {
            case LIST_COLUMN_TYPES.SELECTION:
                const checkbox = document.createElement('input');
                checkbox.type = 'checkbox';
                checkbox.className = 'selection-checkbox';
                checkbox.checked = cellValue === 'true' || cellValue === true;
                checkbox.style.margin = '0 auto';
                checkbox.style.cursor = 'pointer';
                checkbox.addEventListener('change', (e) => {
                    updateCellValueLocal(listId, rowId, column.id, e.target.checked);
                });
                cellContainer.appendChild(checkbox);
                break;
                
            case LIST_COLUMN_TYPES.DATE:
                const dateInput = document.createElement('input');
                dateInput.type = 'date';
                dateInput.className = 'date-input';
                dateInput.value = cellValue;
                dateInput.style.width = '100%';
                dateInput.style.minWidth = '80px';
                dateInput.style.padding = '4px 6px';
                dateInput.style.boxSizing = 'border-box';
                dateInput.style.border = '1px solid var(--border-color)';
                dateInput.style.borderRadius = '3px';
                dateInput.addEventListener('change', (e) => {
                    updateCellValueLocal(listId, rowId, column.id, e.target.value);
                });
                cellContainer.appendChild(dateInput);
                break;
                
            case LIST_COLUMN_TYPES.NUMBER:
                const numberInput = document.createElement('input');
                numberInput.type = 'number';
                numberInput.className = 'number-input';
                numberInput.value = cellValue;
                numberInput.style.width = '100%';
                numberInput.style.minWidth = '60px';
                numberInput.style.padding = '4px 6px';
                numberInput.style.boxSizing = 'border-box';
                numberInput.style.border = '1px solid var(--border-color)';
                numberInput.style.borderRadius = '3px';
                numberInput.addEventListener('change', (e) => {
                    updateCellValueLocal(listId, rowId, column.id, e.target.value);
                });
                cellContainer.appendChild(numberInput);
                break;
                
            default: // TEXT
                const textDiv = document.createElement('div');
                textDiv.className = 'text-cell editable';
                textDiv.textContent = cellValue;
                textDiv.title = cellValue;
                textDiv.style.width = '100%';
                textDiv.style.minWidth = '50px';
                textDiv.style.padding = '4px 6px';
                textDiv.style.boxSizing = 'border-box';
                textDiv.style.overflow = 'hidden';
                textDiv.style.textOverflow = 'ellipsis';
                textDiv.style.whiteSpace = 'nowrap';
                textDiv.style.cursor = 'text';
                textDiv.style.border = '1px solid transparent';
                textDiv.style.borderRadius = '3px';
                
                textDiv.addEventListener('mouseenter', function() {
                    this.style.borderColor = 'var(--border-color)';
                });
                
                textDiv.addEventListener('mouseleave', function() {
                    this.style.borderColor = 'transparent';
                });
                
                textDiv.addEventListener('click', (e) => {
                    // Не редактируем если кликнули по ссылке телефона
                    if (e.target.tagName === 'A') return;
                    
                    e.stopPropagation();
                    editCellValueLocal(textDiv, listId, rowId, column.id);
                });
                
                // Проверяем на наличие телефонов
                if (cellValue && containsPhoneNumber(cellValue)) {
                    setTimeout(() => {
                        highlightPhoneNumbers(textDiv);
                    }, 0);
                }
                
                cellContainer.appendChild(textDiv);
                break;
        }
        
        td.appendChild(cellContainer);
        return td;
    } catch (e) {
        console.error('Ошибка создания ячейки таблицы:', e);
        return document.createElement('td');
    }
}

// ==================== АВТОШИРИНА КОЛОНОК ====================
function autoAdjustColumnWidths(listId) {
    try {
        const table = document.querySelector('.list-table');
        if (!table) return;
        
        const ths = table.querySelectorAll('thead th');
        const tbody = table.querySelector('tbody');
        const rows = tbody ? tbody.querySelectorAll('tr:not(.add-row-row)') : [];
        
        // Для каждой колонки находим максимальную ширину
        ths.forEach((th, colIndex) => {
            if (colIndex === 0 || colIndex === ths.length - 1 || colIndex === ths.length - 2) {
                // Пропускаем номер строки, добавление колонки и действия
                return;
            }
            
            let maxWidth = 50; // Минимальная ширина
            
            // Ширина заголовка
            const headerContent = th.querySelector('.column-name');
            if (headerContent) {
                const tempSpan = document.createElement('span');
                tempSpan.style.position = 'absolute';
                tempSpan.style.visibility = 'hidden';
                tempSpan.style.whiteSpace = 'nowrap';
                tempSpan.style.font = getComputedStyle(headerContent).font;
                tempSpan.textContent = headerContent.textContent || 'Новая колонка';
                document.body.appendChild(tempSpan);
                const headerWidth = tempSpan.scrollWidth + 50; // + отступы и кнопка настроек
                document.body.removeChild(tempSpan);
                maxWidth = Math.max(maxWidth, Math.min(headerWidth, 300));
            }
            
            // Ширина данных в ячейках
            rows.forEach(row => {
                const cells = row.querySelectorAll('td');
                if (cells[colIndex]) {
                    const cellContainer = cells[colIndex].querySelector('div');
                    if (!cellContainer) return;
                    
                    let cellWidth = 50;
                    
                    // Проверяем тип содержимого
                    const textCell = cellContainer.querySelector('.text-cell');
                    const input = cellContainer.querySelector('input');
                    
                    if (textCell) {
                        const tempDiv = document.createElement('div');
                        tempDiv.style.position = 'absolute';
                        tempDiv.style.visibility = 'hidden';
                        tempDiv.style.whiteSpace = 'nowrap';
                        tempDiv.style.font = getComputedStyle(textCell).font;
                        tempDiv.textContent = textCell.textContent || '';
                        document.body.appendChild(tempDiv);
                        cellWidth = tempDiv.scrollWidth + 20; // + отступы
                        document.body.removeChild(tempDiv);
                    } else if (input) {
                        const tempInput = document.createElement('input');
                        tempInput.type = input.type;
                        tempInput.value = input.value;
                        tempInput.style.position = 'absolute';
                        tempInput.style.visibility = 'hidden';
                        tempInput.style.font = getComputedStyle(input).font;
                        tempInput.style.padding = getComputedStyle(input).padding;
                        document.body.appendChild(tempInput);
                        cellWidth = tempInput.scrollWidth + 20;
                        document.body.removeChild(tempInput);
                    }
                    
                    maxWidth = Math.max(maxWidth, Math.min(cellWidth, 300));
                }
            });
            
            // Устанавливаем ширину
            th.style.width = maxWidth + 'px';
            th.style.minWidth = maxWidth + 'px';
            th.style.maxWidth = maxWidth + 'px';
            
            // Устанавливаем ширину для соответствующих ячеек
            rows.forEach(row => {
                const cells = row.querySelectorAll('td');
                if (cells[colIndex]) {
                    cells[colIndex].style.width = maxWidth + 'px';
                    cells[colIndex].style.minWidth = maxWidth + 'px';
                    cells[colIndex].style.maxWidth = maxWidth + 'px';
                }
            });
        });
        
    } catch (e) {
        console.error('Ошибка автонастройки ширины колонок:', e);
    }
}

// ==================== ОБРАБОТЧИКИ СОБЫТИЙ ====================
function addColumnToListLocal(listId) {
    try {
        // Автоматическое имя для новой колонки
        const listData = getListDataById(listId);
        if (!listData) return;
        
        const columnId = generateListColumnId();
        const columnNumber = listData.columns.length + 1;
        const newColumn = {
            id: columnId,
            name: `Колонка ${columnNumber}`,
            type: LIST_COLUMN_TYPES.TEXT,
            width: 'auto',
            order: listData.columns.length
        };
        
        listData.columns.push(newColumn);
        
        // Добавляем значение для новой колонки в каждую строку
        listData.rows.forEach(row => {
            if (!row.data) row.data = {};
            row.data[columnId] = '';
        });
        
        saveListDataById(listId, listData);
        openListLocal(listId);
        
    } catch (e) {
        console.error('Ошибка добавления колонки:', e);
        showNotification('Ошибка добавления колонки', 'error');
    }
}

function addRowToListLocal(listId) {
    try {
        const listData = getListDataById(listId);
        if (!listData) return;
        
        const rowId = generateListRowId();
        const newRow = {
            id: rowId,
            data: {}
        };
        
        // Инициализируем значения для каждой колонки
        listData.columns.forEach(column => {
            newRow.data[column.id] = '';
        });
        
        listData.rows.push(newRow);
        saveListDataById(listId, listData);
        openListLocal(listId);
        
        // Автонастройка ширины
        setTimeout(() => {
            autoAdjustColumnWidths(listId);
        }, 100);
        
    } catch (e) {
        console.error('Ошибка добавления строки:', e);
        showNotification('Ошибка добавления строки', 'error');
    }
}

function deleteRowLocal(listId, rowId) {
    try {
        if (!confirm('Удалить эту строку?')) return;
        
        const listData = getListDataById(listId);
        if (!listData) return;
        
        const index = listData.rows.findIndex(r => r.id === rowId);
        if (index !== -1) {
            listData.rows.splice(index, 1);
            saveListDataById(listId, listData);
            openListLocal(listId);
        }
    } catch (e) {
        console.error('Ошибка удаления строки:', e);
        showNotification('Ошибка удаления строки', 'error');
    }
}

function editColumnNameLocal(columnId, listId, element) {
    try {
        const listData = getListDataById(listId);
        if (!listData) return;
        
        const column = listData.columns.find(c => c.id === columnId);
        if (!column) return;
        
        editElement(element, (newName) => {
            column.name = newName;
            saveListDataById(listId, listData);
            element.textContent = newName;
            
            // Автонастройка ширины
            setTimeout(() => {
                autoAdjustColumnWidths(listId);
            }, 100);
        });
    } catch (e) {
        console.error('Ошибка редактирования названия колонки:', e);
    }
}

function openColumnSettingsLocal(column, listId) {
    try {
        const modal = document.createElement('div');
        modal.className = 'modal show';
        modal.style.zIndex = '1001';
        
        const modalContent = document.createElement('div');
        modalContent.className = 'modal-content';
        modalContent.style.maxWidth = '400px';
        
        const header = document.createElement('div');
        header.className = 'modal-header';
        header.innerHTML = `
            <h3><i class="fas fa-cog"></i> Настройки колонки</h3>
            <button class="close-modal">&times;</button>
        `;
        
        const body = document.createElement('div');
        body.className = 'modal-body';
        body.innerHTML = `
            <div class="setting-item">
                <label for="column-type">Тип колонки:</label>
                <select id="column-type" class="edit-input">
                    <option value="${LIST_COLUMN_TYPES.TEXT}" ${column.type === LIST_COLUMN_TYPES.TEXT ? 'selected' : ''}>Текст</option>
                    <option value="${LIST_COLUMN_TYPES.SELECTION}" ${column.type === LIST_COLUMN_TYPES.SELECTION ? 'selected' : ''}>Выбор (галочка)</option>
                    <option value="${LIST_COLUMN_TYPES.DATE}" ${column.type === LIST_COLUMN_TYPES.DATE ? 'selected' : ''}>Дата</option>
                    <option value="${LIST_COLUMN_TYPES.NUMBER}" ${column.type === LIST_COLUMN_TYPES.NUMBER ? 'selected' : ''}>Число</option>
                </select>
            </div>
        `;
        
        const actions = document.createElement('div');
        actions.className = 'settings-actions';
        actions.innerHTML = `
            <button id="delete-column" class="btn-clear">
                <i class="fas fa-trash"></i> Удалить колонку
            </button>
            <button id="save-column-settings" class="btn-set">
                <i class="fas fa-save"></i> Сохранить
            </button>
        `;
        
        modalContent.appendChild(header);
        modalContent.appendChild(body);
        modalContent.appendChild(actions);
        modal.appendChild(modalContent);
        
        document.body.appendChild(modal);
        
        // Обработчики событий
        const closeModal = () => {
            modal.remove();
        };
        
        modal.querySelector('.close-modal').addEventListener('click', closeModal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });
        
        // Сохранение настроек
        modal.querySelector('#save-column-settings').addEventListener('click', () => {
            const listData = getListDataById(listId);
            if (!listData) return;
            
            const columnToUpdate = listData.columns.find(c => c.id === column.id);
            if (!columnToUpdate) return;
            
            const typeSelect = modal.querySelector('#column-type');
            const newType = typeSelect.value;
            
            // Если тип изменился, конвертируем данные
            if (newType !== columnToUpdate.type) {
                listData.rows.forEach(row => {
                    const currentValue = row.data[column.id];
                    if (newType === LIST_COLUMN_TYPES.SELECTION) {
                        row.data[column.id] = currentValue === 'true' || currentValue === true;
                    } else if (newType === LIST_COLUMN_TYPES.NUMBER) {
                        row.data[column.id] = isNaN(parseFloat(currentValue)) ? '' : parseFloat(currentValue);
                    } else {
                        row.data[column.id] = currentValue;
                    }
                });
            }
            
            columnToUpdate.type = newType;
            
            saveListDataById(listId, listData);
            closeModal();
            openListLocal(listId);
        });
        
        // Удаление колонки
        modal.querySelector('#delete-column').addEventListener('click', () => {
            if (!confirm('Удалить эту колонку? Все данные в ней будут потеряны.')) return;
            
            const listData = getListDataById(listId);
            if (!listData) return;
            
            const columnIndex = listData.columns.findIndex(c => c.id === column.id);
            if (columnIndex !== -1) {
                listData.columns.splice(columnIndex, 1);
                
                // Удаляем данные этой колонки из всех строк
                listData.rows.forEach(row => {
                    if (row.data && row.data[column.id]) {
                        delete row.data[column.id];
                    }
                });
                
                saveListDataById(listId, listData);
                closeModal();
                openListLocal(listId);
            }
        });
        
    } catch (e) {
        console.error('Ошибка открытия настроек колонки:', e);
    }
}

function editCellValueLocal(element, listId, rowId, columnId) {
    try {
        const listData = getListDataById(listId);
        if (!listData) return;
        
        const row = listData.rows.find(r => r.id === rowId);
        if (!row) return;
        
        const currentValue = row.data[columnId] || '';
        
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'edit-input';
        input.value = currentValue;
        input.style.width = '100%';
        input.style.minWidth = '100px';
        input.style.padding = '4px 6px';
        input.style.boxSizing = 'border-box';
        input.style.border = '1px solid var(--accent-color)';
        input.style.borderRadius = '3px';
        
        // Сохраняем оригинальный элемент
        const originalElement = element;
        originalElement.style.display = 'none';
        
        const cellContainer = element.parentElement;
        if (cellContainer) {
            cellContainer.appendChild(input);
            input.focus();
            input.select();
        }
        
        const finishEdit = () => {
            const newValue = input.value.trim();
            input.remove();
            originalElement.style.display = '';
            
            if (newValue !== currentValue) {
                updateCellValueLocal(listId, rowId, columnId, newValue);
                originalElement.textContent = newValue;
                
                // Проверяем на наличие телефонов
                if (containsPhoneNumber(newValue)) {
                    highlightPhoneNumbers(originalElement);
                }
                
                // Автонастройка ширины после изменения
                setTimeout(() => {
                    autoAdjustColumnWidths(listId);
                }, 100);
            }
        };
        
        input.addEventListener('blur', finishEdit);
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') finishEdit();
            if (e.key === 'Escape') {
                input.remove();
                originalElement.style.display = '';
            }
        });
    } catch (e) {
        console.error('Ошибка редактирования значения ячейки:', e);
    }
}

function updateCellValueLocal(listId, rowId, columnId, value) {
    try {
        const listData = getListDataById(listId);
        if (!listData) return;
        
        const row = listData.rows.find(r => r.id === rowId);
        if (!row) return;
        
        if (!row.data) row.data = {};
        row.data[columnId] = value;
        
        saveListDataById(listId, listData);
    } catch (e) {
        console.error('Ошибка обновления значения ячейки:', e);
    }
}

function filterTableLocal(listId, searchText) {
    try {
        const listData = getListDataById(listId);
        if (!listData) return;
        
        const table = document.querySelector('.list-table');
        if (!table) return;
        
        const tbody = table.querySelector('tbody');
        if (!tbody) return;
        
        const rows = tbody.querySelectorAll('tr:not(.add-row-row)');
        const searchLower = searchText.toLowerCase().trim();
        
        if (!searchLower) {
            rows.forEach((row, index) => {
                row.style.display = '';
                const rowNumberCell = row.querySelector('.row-number');
                if (rowNumberCell) {
                    rowNumberCell.textContent = index + 1;
                }
            });
            return;
        }
        
        let visibleRowCount = 0;
        
        rows.forEach((row, index) => {
            const rowData = listData.rows.find(r => r.id === row.dataset.rowId);
            if (!rowData) {
                row.style.display = 'none';
                return;
            }
            
            let found = false;
            
            // Проверяем значения во всех колонках
            Object.values(rowData.data).forEach(cellValue => {
                if (cellValue && cellValue.toString().toLowerCase().includes(searchLower)) {
                    found = true;
                }
            });
            
            if (found) {
                row.style.display = '';
                visibleRowCount++;
                const rowNumberCell = row.querySelector('.row-number');
                if (rowNumberCell) {
                    rowNumberCell.textContent = visibleRowCount;
                }
            } else {
                row.style.display = 'none';
            }
        });
    } catch (e) {
        console.error('Ошибка фильтрации таблицы:', e);
    }
}

// ==================== ПАПКИ ДЛЯ СПИСКОВ ====================
function moveListToFolderLocal(listId, folderId) {
    try {
        const folders = JSON.parse(localStorage.getItem('kanbanFolders') || '{}');
        if (!folders[folderId]) return false;
        
        if (!folders[folderId].listIds) {
            folders[folderId].listIds = [];
        }
        
        if (!folders[folderId].listIds.includes(listId)) {
            folders[folderId].listIds.push(listId);
            localStorage.setItem('kanbanFolders', JSON.stringify(folders));
            return true;
        }
        return false;
    } catch (e) {
        console.error('Ошибка перемещения списка в папку:', e);
        return false;
    }
}

function removeListFromFolderLocal(listId, folderId) {
    try {
        const folders = JSON.parse(localStorage.getItem('kanbanFolders') || '{}');
        if (!folders[folderId] || !folders[folderId].listIds) return false;
        
        const index = folders[folderId].listIds.indexOf(listId);
        if (index > -1) {
            folders[folderId].listIds.splice(index, 1);
            localStorage.setItem('kanbanFolders', JSON.stringify(folders));
            return true;
        }
        return false;
    } catch (e) {
        console.error('Ошибка удаления списка из папки:', e);
        return false;
    }
}

function createListInFolderItemLocal(listId, name, folderId) {
    try {
        const nestedLi = document.createElement('li');
        nestedLi.dataset.id = listId;
        nestedLi.dataset.type = 'list-inside-folder';
        nestedLi.dataset.parentFolder = folderId;
        nestedLi.draggable = true;
        
        const listItem = document.createElement('div');
        listItem.className = 'board-item';
        
        const listName = document.createElement('span');
        listName.className = 'board-name';
        listName.textContent = `→ 📋 ${escapeHtml(name)}`;
        
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'board-delete-btn';
        deleteBtn.title = 'Удалить список';
        
        const deleteIcon = document.createElement('i');
        deleteIcon.className = 'fas fa-trash';
        deleteBtn.appendChild(deleteIcon);
        
        listItem.appendChild(listName);
        listItem.appendChild(deleteBtn);
        nestedLi.appendChild(listItem);
        
        listName.addEventListener('click', function(e) {
            e.stopPropagation();
            const deadlinesBtn = document.getElementById('deadlines-btn');
            if (deadlinesBtn) {
                deadlinesBtn.classList.remove('active');
            }
            window.isDeadlinesViewActive = false;
            openListLocal(listId);
        });
        
        deleteBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            e.preventDefault();
            
            const listData = getListDataById(listId);
            if (!listData) return;
            
            if (confirm(`Удалить список "${listData.name}"?`)) {
                removeListFromFolderLocal(listId, folderId);
                deleteListDataById(listId);
                nestedLi.remove();
                
                if (window.currentBoardId === listId) {
                    const lists = getAllListsData();
                    const listIds = Object.keys(lists);
                    if (listIds.length > 0) {
                        openListLocal(listIds[0]);
                    } else {
                        window.showWelcomeScreen();
                    }
                }
            }
        });
        
        nestedLi.addEventListener('dragstart', function(e) {
            e.dataTransfer.setData('text/plain', `list-inside-folder:${listId}:${folderId}`);
            e.dataTransfer.effectAllowed = 'move';
            e.stopPropagation();
        });
        
        return nestedLi;
    } catch (e) {
        console.error('Ошибка создания элемента списка в папке:', e);
        return null;
    }
}

// ==================== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ====================
function containsPhoneNumber(text) {
    if (!text || typeof text !== 'string') return false;
    
    // Используем функцию из script-core.js если доступна
    if (typeof window.containsPhoneNumber === 'function') {
        return window.containsPhoneNumber(text);
    }
    
    // Локальная реализация
    const phonePatterns = [
        /\+?7\d{10}/g,
        /\+?8\d{10}/g,
        /\b\d{11}\b/g
    ];
    
    for (const pattern of phonePatterns) {
        pattern.lastIndex = 0;
        if (pattern.test(text)) {
            return true;
        }
    }
    
    return false;
}

function highlightPhoneNumbers(element) {
    if (!element || !element.textContent) return;
    
    // Используем функцию из script-core.js если доступна
    if (typeof window.highlightPhoneNumbers === 'function') {
        return window.highlightPhoneNumbers(element);
    }
    
    // Локальная реализация
    let text = element.innerHTML || element.textContent;
    
    text = text.replace(/(\+?[78]\d{10})|\b(\d{11})\b/g, function(match) {
        const cleanNumber = match.replace(/[^\d+]/g, '');
        let telegramNumber = cleanNumber.replace('+', '');
        if (telegramNumber.startsWith('8')) {
            telegramNumber = '7' + telegramNumber.substring(1);
        }
        
        return `<a href="tg://resolve?phone=${telegramNumber}" class="phone-link" target="_blank">${match}</a>`;
    });
    
    element.innerHTML = text;
}

function escapeHtml(text) {
    if (!text) return '';
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, function(m) { return map[m]; });
}

function showNotification(message, type = 'info') {
    // Используем функцию из script-core.js если доступна
    if (typeof window.showNotification === 'function') {
        return window.showNotification(message, type);
    }
    
    // Локальная реализация
    console.log(`${type}: ${message}`);
    alert(message);
}

function editElement(element, onSave) {
    // Используем функцию из script-core.js если доступна
    if (typeof window.editElement === 'function') {
        return window.editElement(element, onSave);
    }
    
    // Локальная реализация
    const originalText = element.textContent || '';
    const newText = prompt('Редактировать:', originalText);
    if (newText !== null && newText !== originalText) {
        element.textContent = newText;
        if (onSave) onSave(newText);
    }
}

// ==================== ИНИЦИАЛИЗАЦИЯ ====================
function initializeListsLocal() {
    try {
        initializeListCountersLocal();
        loadAllListsToSidebarLocal();
        setupListButtonLocal();
        
        // Регистрируем функции в глобальном объекте
        window.kanbanLists = {
            openList: openListLocal,
            getListData: getListDataById,
            getAllLists: getAllListsData,
            saveListData: saveListDataById,
            moveListToFolder: moveListToFolderLocal,
            removeListFromFolder: removeListFromFolderLocal,
            createListInFolderItem: createListInFolderItemLocal
        };
        
    } catch (e) {
        console.error('Ошибка инициализации списков:', e);
    }
}

function loadAllListsToSidebarLocal() {
    try {
        const lists = getAllListsData();
        const folders = JSON.parse(localStorage.getItem('kanbanFolders') || '{}');
        
        // Получаем списки, которые уже в папках
        const listsInFolders = new Set();
        Object.values(folders).forEach(folder => {
            if (folder && folder.listIds && Array.isArray(folder.listIds)) {
                folder.listIds.forEach(id => listsInFolders.add(id));
            }
        });
        
        // Добавляем списки, которые не в папках
        Object.keys(lists).forEach(listId => {
            if (!listsInFolders.has(listId)) {
                const listData = lists[listId];
                if (listData && listData.name) {
                    createListItemLocal(listId, listData.name);
                }
            }
        });
        
    } catch (e) {
        console.error('Ошибка загрузки списков в сайдбар:', e);
    }
}

function setupListButtonLocal() {
    try {
        const sidebarButtons = document.querySelector('.sidebar-buttons');
        if (!sidebarButtons) return;
        
        const addListBtn = document.createElement('button');
        addListBtn.id = 'add-list-btn';
        addListBtn.className = 'sidebar-btn';
        addListBtn.style.background = 'linear-gradient(135deg, #8a2be2, #4a00e0)';
        addListBtn.innerHTML = '<i class="fas fa-list"></i> Новый список';
        
        addListBtn.addEventListener('click', function() {
            const listName = prompt('Введите название нового списка:');
            if (listName && listName.trim()) {
                createListLocal(listName.trim());
            }
        });
        
        // Вставляем после кнопки добавления доски
        const addBoardBtn = document.getElementById('add-board-btn');
        if (addBoardBtn && addBoardBtn.parentNode) {
            addBoardBtn.parentNode.insertBefore(addListBtn, addBoardBtn.nextSibling);
        }
    } catch (e) {
        console.error('Ошибка настройки кнопки списка:', e);
    }
}

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', initializeListsLocal);