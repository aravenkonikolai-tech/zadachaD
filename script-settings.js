'use strict';

// ==================== ГЛОБАЛЬНЫЕ ПЕРЕМЕННЫЕ ====================
let currentSettings = {
    columnOpacity: 80,
    fontFamily: 'system-ui',
    fontSize: 14,
    boardBackground: { type: 'default', customUrl: null },
    accentColor: '#4a90e2',
    compactMode: false,
    theme: 'light', // Добавляем тему
    telegramSettings: {}
};

// ==================== ИНИЦИАЛИЗАЦИЯ ====================
function initializeSettings() {
    try {
        loadSettings();
        setupSettingsModal();
        setupEventListeners();
        applySettings();
    } catch (e) {
        console.error('Ошибка инициализации настроек:', e);
    }
}

// ==================== ЗАГРУЗКА И СОХРАНЕНИЕ НАСТРОЕК ====================
function loadSettings() {
    try {
        const saved = localStorage.getItem('kanbanSettings');
        if (saved) {
            const parsed = JSON.parse(saved);
            currentSettings = {
                ...currentSettings,
                ...parsed,
                telegramSettings: parsed.telegramSettings || {}
            };
        }
    } catch (e) {
        console.error('Ошибка загрузки настроек:', e);
        resetSettings();
    }
}

function saveSettings() {
    try {
        // Обновляем текущие настройки из UI
        updateSettingsFromUI();
        
        localStorage.setItem('kanbanSettings', JSON.stringify(currentSettings));
        
        // Применяем настройки
        applySettings();
        
        showNotification('Настройки сохранены', 'success');
    } catch (e) {
        console.error('Ошибка сохранения настроек:', e);
        showNotification('Ошибка сохранения настроек', 'error');
    }
}

function updateSettingsFromUI() {
    try {
        // Прозрачность колонок
        const opacitySlider = document.getElementById('column-opacity');
        if (opacitySlider) {
            currentSettings.columnOpacity = parseInt(opacitySlider.value);
        }
        
        // Шрифт
        const fontFamilySelect = document.getElementById('font-family');
        if (fontFamilySelect) {
            currentSettings.fontFamily = fontFamilySelect.value;
        }
        
        // Размер шрифта
        const fontSizeSlider = document.getElementById('font-size');
        if (fontSizeSlider) {
            currentSettings.fontSize = parseInt(fontSizeSlider.value);
        }
        
        // Компактный режим
        const compactModeCheckbox = document.getElementById('compact-mode');
        if (compactModeCheckbox) {
            currentSettings.compactMode = compactModeCheckbox.checked;
        }
        
        // Фон доски
        const boardBackgroundSelect = document.getElementById('board-background');
        if (boardBackgroundSelect) {
            currentSettings.boardBackground.type = boardBackgroundSelect.value;
        }
        
        // Цвет акцента
        const accentColorInput = document.getElementById('accent-color');
        if (accentColorInput) {
            currentSettings.accentColor = accentColorInput.value;
        }
        
        // Тема
        const themeSelect = document.getElementById('theme-select');
        if (themeSelect) {
            currentSettings.theme = themeSelect.value;
        }
        
        // Настройки Telegram
        const botToken = document.getElementById('bot-token');
        const chatId = document.getElementById('chat-id');
        const overdueNotifications = document.getElementById('overdue-notifications');
        const todayNotifications = document.getElementById('today-notifications');
        const notifyTime = document.getElementById('notify-time');
        const overdueFrequency = document.getElementById('overdue-frequency');
        const todayFrequency = document.getElementById('today-frequency');
        
        currentSettings.telegramSettings = {
            botToken: botToken ? botToken.value : '',
            chatId: chatId ? chatId.value : '',
            overdueNotifications: overdueNotifications ? overdueNotifications.checked : false,
            todayNotifications: todayNotifications ? todayNotifications.checked : true,
            notifyTime: notifyTime ? notifyTime.value : '09:00',
            overdueFrequency: overdueFrequency ? parseInt(overdueFrequency.value) : 24,
            todayFrequency: todayFrequency ? parseInt(todayFrequency.value) : 6
        };
    } catch (e) {
        console.error('Ошибка обновления настроек из UI:', e);
    }
}

function resetSettings() {
    try {
        currentSettings = {
            columnOpacity: 80,
            fontFamily: 'system-ui',
            fontSize: 14,
            boardBackground: { type: 'default', customUrl: null },
            accentColor: '#4a90e2',
            compactMode: false,
            theme: 'light',
            telegramSettings: {}
        };
        
        saveSettings();
        loadSettingsToUI();
        applySettings();
        
        showNotification('Настройки сброшены', 'success');
    } catch (e) {
        console.error('Ошибка сброса настроек:', e);
    }
}

function loadSettingsToUI() {
    try {
        // Прозрачность колонок
        const opacitySlider = document.getElementById('column-opacity');
        const opacityValue = document.getElementById('opacity-value');
        if (opacitySlider && opacityValue) {
            opacitySlider.value = currentSettings.columnOpacity;
            opacityValue.textContent = `${currentSettings.columnOpacity}%`;
        }
        
        // Шрифт
        const fontFamilySelect = document.getElementById('font-family');
        if (fontFamilySelect) {
            fontFamilySelect.value = currentSettings.fontFamily;
        }
        
        // Размер шрифта
        const fontSizeSlider = document.getElementById('font-size');
        const fontSizeValue = document.getElementById('font-size-value');
        if (fontSizeSlider && fontSizeValue) {
            fontSizeSlider.value = currentSettings.fontSize;
            fontSizeValue.textContent = `${currentSettings.fontSize}px`;
        }
        
        // Компактный режим
        const compactModeCheckbox = document.getElementById('compact-mode');
        if (compactModeCheckbox) {
            compactModeCheckbox.checked = currentSettings.compactMode;
        }
        
        // Фон доски
        const boardBackgroundSelect = document.getElementById('board-background');
        if (boardBackgroundSelect) {
            boardBackgroundSelect.value = currentSettings.boardBackground.type;
            updateBackgroundUploadVisibility(currentSettings.boardBackground.type);
        }
        
        // Цвет акцента
        const accentColorInput = document.getElementById('accent-color');
        if (accentColorInput) {
            accentColorInput.value = currentSettings.accentColor;
        }
        
        // Тема
        const themeSelect = document.getElementById('theme-select');
        if (themeSelect) {
            themeSelect.value = currentSettings.theme || 'light';
        }
        
        // Настройки Telegram
        const botToken = document.getElementById('bot-token');
        const chatId = document.getElementById('chat-id');
        const overdueNotifications = document.getElementById('overdue-notifications');
        const todayNotifications = document.getElementById('today-notifications');
        const notifyTime = document.getElementById('notify-time');
        const overdueFrequency = document.getElementById('overdue-frequency');
        const todayFrequency = document.getElementById('today-frequency');
        
        if (currentSettings.telegramSettings) {
            if (botToken) botToken.value = currentSettings.telegramSettings.botToken || '';
            if (chatId) chatId.value = currentSettings.telegramSettings.chatId || '';
            if (overdueNotifications) overdueNotifications.checked = currentSettings.telegramSettings.overdueNotifications || false;
            if (todayNotifications) todayNotifications.checked = currentSettings.telegramSettings.todayNotifications !== false;
            if (notifyTime) notifyTime.value = currentSettings.telegramSettings.notifyTime || '09:00';
            if (overdueFrequency) overdueFrequency.value = currentSettings.telegramSettings.overdueFrequency || '24';
            if (todayFrequency) todayFrequency.value = currentSettings.telegramSettings.todayFrequency || '6';
        }
    } catch (e) {
        console.error('Ошибка загрузки настроек в UI:', e);
    }
}

// ==================== ПРИМЕНЕНИЕ НАСТРОЕК ====================
function applySettings() {
    try {
        // Прозрачность колонок
        updateColumnOpacity(currentSettings.columnOpacity);
        
        // Шрифт
        updateFontFamily(currentSettings.fontFamily);
        
        // Размер шрифта
        updateFontSize(currentSettings.fontSize);
        
        // Компактный режим
        if (currentSettings.compactMode) {
            enableCompactMode();
        } else {
            disableCompactMode();
        }
        
        // Фон доски
        setBoardBackground(
            currentSettings.boardBackground.type,
            currentSettings.boardBackground.customUrl
        );
        
        // Цвет акцента
        updateAccentColor(currentSettings.accentColor);
        
        // Тема
        updateTheme(currentSettings.theme);
        
        // Настройки Telegram
        if (window.initializeTelegramNotifications) {
            window.initializeTelegramNotifications();
        }
    } catch (e) {
        console.error('Ошибка применения настроек:', e);
    }
}

function updateColumnOpacity(value) {
    try {
        const opacity = value / 100;
        document.documentElement.style.setProperty('--column-opacity', opacity);
        
        const columns = document.querySelectorAll('.column');
        columns.forEach(column => {
            const currentBg = getComputedStyle(column).backgroundColor;
            const rgbMatch = currentBg.match(/(\d+),\s*(\d+),\s*(\d+)/);
            
            if (rgbMatch) {
                const r = rgbMatch[1];
                const g = rgbMatch[2];
                const b = rgbMatch[3];
                column.style.backgroundColor = `rgba(${r}, ${g}, ${b}, ${opacity})`;
            }
        });
    } catch (e) {
        console.error('Ошибка обновления прозрачности колонок:', e);
    }
}

function updateFontFamily(font) {
    try {
        document.documentElement.style.setProperty('--font-family', font);
        document.body.style.fontFamily = font;
    } catch (e) {
        console.error('Ошибка обновления шрифта:', e);
    }
}

function updateFontSize(size) {
    try {
        document.documentElement.style.setProperty('--font-size', `${size}px`);
        document.documentElement.style.fontSize = `${size}px`;
    } catch (e) {
        console.error('Ошибка обновления размера шрифта:', e);
    }
}

function setBoardBackground(type, customUrl = null) {
    try {
        const board = document.querySelector('.main-content');
        if (!board) return;
        
        switch(type) {
            case 'default':
                board.style.background = 'var(--main-bg)';
                board.style.backgroundImage = 'none';
                break;
            case 'gradient':
                board.style.background = 'linear-gradient(135deg, var(--accent-color) 0%, var(--main-bg) 100%)';
                board.style.backgroundImage = 'none';
                break;
            case 'pattern':
                board.style.backgroundImage = 'url("data:image/svg+xml,%3Csvg width=\'20\' height=\'20\' viewBox=\'0 0 20 20\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'%234a90e2\' fill-opacity=\'0.1\' fill-rule=\'evenodd\'%3E%3Ccircle cx=\'3\' cy=\'3\' r=\'3\'/%3E%3Ccircle cx=\'13\' cy=\'13\' r=\'3\'/%3E%3C/g%3E%3C/svg%3E")';
                board.style.backgroundSize = 'auto';
                break;
            case 'custom':
                if (customUrl) {
                    board.style.backgroundImage = `url("${customUrl}")`;
                    board.style.backgroundSize = 'cover';
                } else {
                    board.style.background = 'var(--main-bg)';
                    board.style.backgroundImage = 'none';
                }
                break;
        }
    } catch (e) {
        console.error('Ошибка установки фона доски:', e);
    }
}

function updateAccentColor(color) {
    try {
        document.documentElement.style.setProperty('--accent-color', color);
        
        const r = parseInt(color.substr(1, 2), 16);
        const g = parseInt(color.substr(3, 2), 16);
        const b = parseInt(color.substr(5, 2), 16);
        
        const hoverColor = `rgb(${Math.max(0, r - 25)}, ${Math.max(0, g - 25)}, ${Math.max(0, b - 25)})`;
        document.documentElement.style.setProperty('--accent-hover', hoverColor);
        
        const modalHeaders = document.querySelectorAll('.modal-header');
        modalHeaders.forEach(header => {
            header.style.background = color;
        });
    } catch (e) {
        console.error('Ошибка обновления цвета акцента:', e);
    }
}

function updateTheme(theme) {
    try {
        const body = document.body;
        
        if (theme === 'dark') {
            body.classList.add('dark-theme');
        } else {
            body.classList.remove('dark-theme');
        }
        
        // Обновляем глобальную переменную в script-core.js
        if (typeof window.isDarkTheme !== 'undefined') {
            window.isDarkTheme = theme === 'dark';
        }
    } catch (e) {
        console.error('Ошибка обновления темы:', e);
    }
}

// ==================== УПРАВЛЕНИЕ МОДАЛЬНЫМ ОКНОМ ====================
function setupSettingsModal() {
    try {
        const settingsBtn = document.getElementById('settings-btn');
        const settingsModal = document.getElementById('settings-modal');
        const closeModalBtn = settingsModal.querySelector('.close-modal');
        const resetBtn = document.getElementById('reset-settings');
        const saveBtn = document.getElementById('save-settings');
        const disableTelegramBtn = document.getElementById('disable-telegram');
        
        if (settingsBtn && settingsModal) {
            settingsBtn.addEventListener('click', function() {
                loadSettingsToUI();
                settingsModal.classList.add('show');
            });
        }
        
        if (closeModalBtn) {
            closeModalBtn.addEventListener('click', function() {
                settingsModal.classList.remove('show');
            });
        }
        
        if (settingsModal) {
            settingsModal.addEventListener('click', function(e) {
                if (e.target === settingsModal) {
                    settingsModal.classList.remove('show');
                }
            });
        }
        
        if (resetBtn) {
            resetBtn.addEventListener('click', resetSettings);
        }
        
        if (saveBtn) {
            saveBtn.addEventListener('click', function() {
                saveSettings();
                setTimeout(() => {
                    settingsModal.classList.remove('show');
                }, 500);
            });
        }
        
        if (disableTelegramBtn) {
            disableTelegramBtn.addEventListener('click', function() {
                if (confirm('Вы уверены, что хотите отключить уведомления Telegram?')) {
                    currentSettings.telegramSettings = {};
                    saveSettings();
                    showNotification('Уведомления Telegram отключены', 'success');
                }
            });
        }
    } catch (e) {
        console.error('Ошибка настройки модального окна настроек:', e);
    }
}

function setupEventListeners() {
    try {
        // Вкладки настроек
        const tabs = document.querySelectorAll('.settings-tab');
        tabs.forEach(tab => {
            tab.addEventListener('click', function() {
                const tabId = this.dataset.tab;
                switchTab(tabId);
            });
        });
        
        // Ползунки
        const opacitySlider = document.getElementById('column-opacity');
        const opacityValue = document.getElementById('opacity-value');
        if (opacitySlider && opacityValue) {
            opacitySlider.addEventListener('input', function() {
                opacityValue.textContent = `${this.value}%`;
                updateColumnOpacity(this.value);
            });
        }
        
        const fontSizeSlider = document.getElementById('font-size');
        const fontSizeValue = document.getElementById('font-size-value');
        if (fontSizeSlider && fontSizeValue) {
            fontSizeSlider.addEventListener('input', function() {
                fontSizeValue.textContent = `${this.value}px`;
                updateFontSize(this.value);
            });
        }
        
        // Выбор фона
        const boardBackgroundSelect = document.getElementById('board-background');
        if (boardBackgroundSelect) {
            boardBackgroundSelect.addEventListener('change', function() {
                updateBackgroundUploadVisibility(this.value);
                if (this.value !== 'custom') {
                    setBoardBackground(this.value);
                }
            });
        }
        
        // Загрузка своего фона
        const bgUpload = document.getElementById('bg-upload');
        if (bgUpload) {
            bgUpload.addEventListener('change', function(e) {
                if (e.target.files && e.target.files[0]) {
                    const file = e.target.files[0];
                    const reader = new FileReader();
                    
                    reader.onload = function(event) {
                        currentSettings.boardBackground.customUrl = event.target.result;
                        setBoardBackground('custom', event.target.result);
                    };
                    
                    reader.readAsDataURL(file);
                }
            });
        }
        
        const clearBgBtn = document.getElementById('clear-bg');
        if (clearBgBtn) {
            clearBgBtn.addEventListener('click', function() {
                currentSettings.boardBackground.customUrl = null;
                setBoardBackground('default');
                const bgUpload = document.getElementById('bg-upload');
                if (bgUpload) bgUpload.value = '';
            });
        }
        
        // Превью фона
        const previewItems = document.querySelectorAll('.preview-item');
        previewItems.forEach(item => {
            item.addEventListener('click', function() {
                const bgType = this.dataset.bg;
                const boardBackgroundSelect = document.getElementById('board-background');
                if (boardBackgroundSelect) {
                    boardBackgroundSelect.value = bgType;
                    updateBackgroundUploadVisibility(bgType);
                    setBoardBackground(bgType);
                }
            });
        });
        
        // Цвет акцента
        const accentColorInput = document.getElementById('accent-color');
        if (accentColorInput) {
            accentColorInput.addEventListener('input', function() {
                updateAccentColor(this.value);
            });
        }
        
        // Тема
        const themeSelect = document.getElementById('theme-select');
        if (themeSelect) {
            themeSelect.addEventListener('change', function() {
                updateTheme(this.value);
            });
        }
        
        // Настройки Telegram
        const tokenVisibilityBtn = document.getElementById('toggle-token-visibility');
        if (tokenVisibilityBtn) {
            tokenVisibilityBtn.addEventListener('click', function() {
                const tokenInput = document.getElementById('bot-token');
                if (tokenInput) {
                    if (tokenInput.type === 'password') {
                        tokenInput.type = 'text';
                        this.innerHTML = '<i class="fas fa-eye-slash"></i>';
                    } else {
                        tokenInput.type = 'password';
                        this.innerHTML = '<i class="fas fa-eye"></i>';
                    }
                }
            });
        }
        
        const getChatIdBtn = document.getElementById('get-chat-id');
        if (getChatIdBtn) {
            getChatIdBtn.addEventListener('click', function() {
                alert('Как получить Chat ID:\n\n1. Напишите в Telegram боту @userinfobot\n2. Отправьте команду /start\n3. Бот покажет ваш Chat ID\n4. Скопируйте его и вставьте в поле Chat ID');
            });
        }
        
        const testConnectionBtn = document.getElementById('test-bot-connection');
        if (testConnectionBtn) {
            testConnectionBtn.addEventListener('click', testTelegramConnection);
        }
    } catch (e) {
        console.error('Ошибка настройки обработчиков событий:', e);
    }
}

// ==================== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ====================
function switchTab(tabId) {
    try {
        // Скрываем все вкладки
        const tabContents = document.querySelectorAll('.settings-tab-content');
        tabContents.forEach(content => {
            content.classList.remove('active');
        });
        
        // Убираем активный класс со всех кнопок
        const tabs = document.querySelectorAll('.settings-tab');
        tabs.forEach(tab => {
            tab.classList.remove('active');
        });
        
        // Показываем выбранную вкладку
        const activeTabContent = document.getElementById(`${tabId}-tab`);
        if (activeTabContent) {
            activeTabContent.classList.add('active');
        }
        
        // Активируем кнопку
        const activeTabButton = document.querySelector(`.settings-tab[data-tab="${tabId}"]`);
        if (activeTabButton) {
            activeTabButton.classList.add('active');
        }
    } catch (e) {
        console.error('Ошибка переключения вкладок:', e);
    }
}

function updateBackgroundUploadVisibility(backgroundType) {
    try {
        const customBgUpload = document.getElementById('custom-bg-upload');
        if (customBgUpload) {
            if (backgroundType === 'custom') {
                customBgUpload.style.display = 'block';
            } else {
                customBgUpload.style.display = 'none';
            }
        }
    } catch (e) {
        console.error('Ошибка обновления видимости загрузки фона:', e);
    }
}

function testTelegramConnection() {
    try {
        const connectionStatus = document.getElementById('connection-status');
        const botToken = document.getElementById('bot-token');
        const chatId = document.getElementById('chat-id');
        
        if (!botToken || !chatId) return;
        
        const token = botToken.value.trim();
        const id = chatId.value.trim();
        
        if (!token || !id) {
            showNotification('Заполните поля токена и Chat ID', 'warning');
            return;
        }
        
        if (connectionStatus) {
            connectionStatus.textContent = 'Проверка...';
            connectionStatus.className = 'checking';
        }
        
        // Проверка подключения
        fetch(`https://api.telegram.org/bot${token}/getMe`)
            .then(response => response.json())
            .then(data => {
                if (data.ok) {
                    // Проверяем Chat ID
                    fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            chat_id: id,
                            text: '✅ Kanban Board: Подключение успешно установлено!'
                        })
                    })
                    .then(response => response.json())
                    .then(sendData => {
                        if (sendData.ok) {
                            if (connectionStatus) {
                                connectionStatus.textContent = 'Подключено';
                                connectionStatus.className = 'connected';
                            }
                            showNotification('Подключение к Telegram успешно установлено!', 'success');
                        } else {
                            throw new Error('Неверный Chat ID');
                        }
                    })
                    .catch(error => {
                        if (connectionStatus) {
                            connectionStatus.textContent = 'Ошибка Chat ID';
                            connectionStatus.className = 'disconnected';
                        }
                        showNotification('Неверный Chat ID', 'error');
                    });
                } else {
                    throw new Error('Неверный токен бота');
                }
            })
            .catch(error => {
                if (connectionStatus) {
                    connectionStatus.textContent = 'Ошибка подключения';
                    connectionStatus.className = 'disconnected';
                }
                showNotification('Ошибка подключения к Telegram: ' + error.message, 'error');
            });
    } catch (e) {
        console.error('Ошибка проверки подключения Telegram:', e);
        if (connectionStatus) {
            connectionStatus.textContent = 'Ошибка проверки';
            connectionStatus.className = 'disconnected';
        }
        showNotification('Ошибка проверки подключения', 'error');
    }
}

// ==================== ПУБЛИЧНЫЙ API ====================
function getCurrentSettings() {
    return JSON.parse(JSON.stringify(currentSettings));
}

function getTelegramSettings() {
    return currentSettings.telegramSettings ? JSON.parse(JSON.stringify(currentSettings.telegramSettings)) : {};
}

function getTelegramSettingsFromSettings() {
    return currentSettings.telegramSettings ? JSON.parse(JSON.stringify(currentSettings.telegramSettings)) : {};
}

// Регистрируем в глобальном объекте
window.getTelegramSettingsFromSettings = getTelegramSettingsFromSettings;

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', initializeSettings);