'use strict';

// ==================== НАСТРОЙКИ TELEGRAM БОТА ====================
let telegramBotToken = '';
let telegramChatId = '';
let telegramEnabled = false;
let notificationInterval = null;
let lastNotificationTime = 0;

// ==================== ИНИЦИАЛИЗАЦИЯ ====================
function initializeTelegramBot() {
    try {
        loadTelegramSettings();
        
        if (telegramEnabled && telegramBotToken && telegramChatId) {
            startNotificationInterval();
        }
    } catch (e) {
        console.error('Ошибка инициализации Telegram бота:', e);
    }
}

// ==================== ЗАГРУЗКА НАСТРОЕК ====================
function loadTelegramSettings() {
    try {
        // Пытаемся получить настройки из script-settings.js
        if (typeof getTelegramSettingsFromSettings !== 'undefined') {
            const settings = getTelegramSettingsFromSettings();
            telegramBotToken = settings.botToken || '';
            telegramChatId = settings.chatId || '';
            telegramEnabled = telegramBotToken !== '' && telegramChatId !== '';
            return;
        }
        
        // Иначе загружаем напрямую из localStorage
        const settings = localStorage.getItem('kanbanSettings');
        if (settings) {
            const parsed = JSON.parse(settings);
            telegramBotToken = parsed.telegramSettings?.botToken || '';
            telegramChatId = parsed.telegramSettings?.chatId || '';
            telegramEnabled = telegramBotToken !== '' && telegramChatId !== '';
        }
        
        // Если настроек нет в script-settings, проверяем старые настройки
        if (!telegramBotToken) {
            const oldToken = localStorage.getItem('telegramBotToken');
            const oldChatId = localStorage.getItem('telegramChatId');
            
            if (oldToken && oldChatId) {
                telegramBotToken = oldToken;
                telegramChatId = oldChatId;
                telegramEnabled = true;
                
                // Миграция старых настроек
                saveTelegramSettingsToNewFormat(oldToken, oldChatId);
            }
        }
    } catch (e) {
        console.error('Ошибка загрузки настроек Telegram:', e);
    }
}

function saveTelegramSettingsToNewFormat(token, chatId) {
    try {
        const settings = {
            botToken: token,
            chatId: chatId,
            overdueNotifications: localStorage.getItem('telegramOverdueNotifications') === 'true',
            todayNotifications: localStorage.getItem('telegramTodayNotifications') !== 'false',
            notifyTime: localStorage.getItem('telegramNotifyTime') || '09:00',
            overdueFrequency: parseInt(localStorage.getItem('telegramOverdueFrequency') || '24'),
            todayFrequency: parseInt(localStorage.getItem('telegramTodayFrequency') || '6')
        };
        
        // Получаем текущие настройки
        const currentSettings = JSON.parse(localStorage.getItem('kanbanSettings') || '{}');
        currentSettings.telegramSettings = settings;
        
        // Сохраняем
        localStorage.setItem('kanbanSettings', JSON.stringify(currentSettings));
    } catch (e) {
        console.error('Ошибка миграции настроек Telegram:', e);
    }
}

// ==================== УПРАВЛЕНИЕ УВЕДОМЛЕНИЯМИ ====================
function startNotificationInterval() {
    try {
        if (notificationInterval) {
            clearInterval(notificationInterval);
        }
        
        // Проверяем каждую минуту
        notificationInterval = setInterval(checkAndSendNotifications, 60000);
        
        console.log('Интервал уведомлений Telegram запущен');
    } catch (e) {
        console.error('Ошибка запуска интервала уведомлений:', e);
    }
}

function stopNotificationInterval() {
    try {
        if (notificationInterval) {
            clearInterval(notificationInterval);
            notificationInterval = null;
            console.log('Интервал уведомлений Telegram остановлен');
        }
    } catch (e) {
        console.error('Ошибка остановки интервала уведомлений:', e);
    }
}

function checkAndSendNotifications() {
    try {
        if (!telegramEnabled || !telegramBotToken || !telegramChatId) {
            return;
        }
        
        const now = new Date();
        const currentTime = now.getHours() * 60 + now.getMinutes();
        
        // Получаем настройки из localStorage
        const settings = JSON.parse(localStorage.getItem('kanbanSettings') || '{}');
        const telegramSettings = settings.telegramSettings || {};
        
        // Проверяем, нужно ли отправлять уведомления в это время
        const notifyTime = telegramSettings.notifyTime || '09:00';
        const [notifyHour, notifyMinute] = notifyTime.split(':').map(Number);
        const notifyMinutes = notifyHour * 60 + notifyMinute;
        
        // Разница от последнего уведомления
        const timeSinceLastNotification = Date.now() - lastNotificationTime;
        
        // Получаем задачи
        const overdueTasks = getOverdueTasks();
        const todayTasks = getTodayTasks();
        
        let message = '';
        let shouldSend = false;
        
        // Проверяем просроченные задачи
        if (telegramSettings.overdueNotifications && overdueTasks.length > 0) {
            const frequency = telegramSettings.overdueFrequency || 24;
            const frequencyMs = frequency * 60 * 60 * 1000;
            
            if (timeSinceLastNotification > frequencyMs) {
                message += `⚠️ *Просроченные задачи* (${overdueTasks.length}):\n`;
                overdueTasks.forEach((task, index) => {
                    message += `${index + 1}. ${task.text}\n`;
                    if (task.board) {
                        message += `   📁 Доска: ${task.board}\n`;
                    }
                });
                message += '\n';
                shouldSend = true;
            }
        }
        
        // Проверяем задачи на сегодня
        if (telegramSettings.todayNotifications !== false && todayTasks.length > 0) {
            const frequency = telegramSettings.todayFrequency || 6;
            const frequencyMs = frequency * 60 * 60 * 1000;
            
            if (timeSinceLastNotification > frequencyMs) {
                message += `📅 *Задачи на сегодня* (${todayTasks.length}):\n`;
                todayTasks.forEach((task, index) => {
                    message += `${index + 1}. ${task.text}\n`;
                    if (task.board) {
                        message += `   📁 Доска: ${task.board}\n`;
                    }
                });
                shouldSend = true;
            }
        }
        
        // Отправляем уведомление
        if (shouldSend && message.trim()) {
            sendTelegramMessage(message);
            lastNotificationTime = Date.now();
        }
    } catch (e) {
        console.error('Ошибка проверки уведомлений:', e);
    }
}

// ==================== ПОЛУЧЕНИЕ ЗАДАЧ ====================
function getOverdueTasks() {
    try {
        const tasks = [];
        const boards = JSON.parse(localStorage.getItem('kanbanBoards') || '{}');
        
        Object.keys(boards).forEach(boardId => {
            const board = boards[boardId];
            if (board && board.columns) {
                board.columns.forEach(column => {
                    if (column.tasks) {
                        column.tasks.forEach(task => {
                            // Пропускаем выполненные задачи
                            if (task.completed) return;
                            
                            // Проверяем дедлайн
                            if (task.deadline) {
                                const deadlineDate = new Date(task.deadline);
                                const today = new Date();
                                today.setHours(0, 0, 0, 0);
                                deadlineDate.setHours(0, 0, 0, 0);
                                
                                if (deadlineDate < today) {
                                    tasks.push({
                                        text: task.text,
                                        board: board.title,
                                        deadline: task.deadline
                                    });
                                }
                            }
                            
                            // Проверяем подзадачи
                            if (task.subtasks) {
                                task.subtasks.forEach(subtask => {
                                    if (subtask.completed) return;
                                    
                                    if (subtask.deadline) {
                                        const deadlineDate = new Date(subtask.deadline);
                                        const today = new Date();
                                        today.setHours(0, 0, 0, 0);
                                        deadlineDate.setHours(0, 0, 0, 0);
                                        
                                        if (deadlineDate < today) {
                                            tasks.push({
                                                text: `• ${subtask.text}`,
                                                board: board.title,
                                                deadline: subtask.deadline
                                            });
                                        }
                                    }
                                });
                            }
                        });
                    }
                });
            }
        });
        
        return tasks;
    } catch (e) {
        console.error('Ошибка получения просроченных задач:', e);
        return [];
    }
}

function getTodayTasks() {
    try {
        const tasks = [];
        const boards = JSON.parse(localStorage.getItem('kanbanBoards') || '{}');
        
        Object.keys(boards).forEach(boardId => {
            const board = boards[boardId];
            if (board && board.columns) {
                board.columns.forEach(column => {
                    if (column.tasks) {
                        column.tasks.forEach(task => {
                            // Пропускаем выполненные задачи
                            if (task.completed) return;
                            
                            // Проверяем дедлайн
                            if (task.deadline) {
                                const deadlineDate = new Date(task.deadline);
                                const today = new Date();
                                today.setHours(0, 0, 0, 0);
                                deadlineDate.setHours(0, 0, 0, 0);
                                
                                if (deadlineDate.getTime() === today.getTime()) {
                                    tasks.push({
                                        text: task.text,
                                        board: board.title,
                                        deadline: task.deadline
                                    });
                                }
                            }
                            
                            // Проверяем подзадачи
                            if (task.subtasks) {
                                task.subtasks.forEach(subtask => {
                                    if (subtask.completed) return;
                                    
                                    if (subtask.deadline) {
                                        const deadlineDate = new Date(subtask.deadline);
                                        const today = new Date();
                                        today.setHours(0, 0, 0, 0);
                                        deadlineDate.setHours(0, 0, 0, 0);
                                        
                                        if (deadlineDate.getTime() === today.getTime()) {
                                            tasks.push({
                                                text: `• ${subtask.text}`,
                                                board: board.title,
                                                deadline: subtask.deadline
                                            });
                                        }
                                    }
                                });
                            }
                        });
                    }
                });
            }
        });
        
        return tasks;
    } catch (e) {
        console.error('Ошибка получения задач на сегодня:', e);
        return [];
    }
}

// ==================== ОТПРАВКА СООБЩЕНИЙ ====================
function sendTelegramMessage(message) {
    try {
        if (!telegramBotToken || !telegramChatId || !telegramEnabled) {
            console.warn('Telegram не настроен или отключен');
            return false;
        }
        
        // Экранируем специальные символы Markdown
        const escapedMessage = message.replace(/([_*[\]()~`>#+\-=|{}.!])/g, '\\$1');
        
        fetch(`https://api.telegram.org/bot${telegramBotToken}/sendMessage`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                chat_id: telegramChatId,
                text: escapedMessage,
                parse_mode: 'MarkdownV2',
                disable_web_page_preview: true
            })
        })
        .then(response => response.json())
        .then(data => {
            if (data.ok) {
                console.log('Telegram сообщение отправлено успешно');
                return true;
            } else {
                console.error('Ошибка отправки Telegram сообщения:', data.description);
                return false;
            }
        })
        .catch(error => {
            console.error('Ошибка сети при отправке Telegram сообщения:', error);
            return false;
        });
        
        return true;
    } catch (e) {
        console.error('Ошибка отправки Telegram сообщения:', e);
        return false;
    }
}

function sendTestMessage() {
    try {
        const message = '✅ *Kanban Board*\n\nТестовое сообщение успешно отправлено!\n\nБот работает корректно.';
        return sendTelegramMessage(message);
    } catch (e) {
        console.error('Ошибка отправки тестового сообщения:', e);
        return false;
    }
}

// ==================== ПУБЛИЧНЫЙ API ====================
function enableTelegramNotifications() {
    telegramEnabled = true;
    startNotificationInterval();
    console.log('Уведомления Telegram включены');
}

function disableTelegramNotifications() {
    telegramEnabled = false;
    stopNotificationInterval();
    console.log('Уведомления Telegram отключены');
}

function updateTelegramSettings(token, chatId, enabled = true) {
    telegramBotToken = token;
    telegramChatId = chatId;
    telegramEnabled = enabled && token && chatId;
    
    if (telegramEnabled) {
        startNotificationInterval();
    } else {
        stopNotificationInterval();
    }
}

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', initializeTelegramBot);