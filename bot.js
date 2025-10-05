const mineflayer = require('mineflayer')
const { pathfinder, Movements, goals: { GoalFollow } } = require('mineflayer-pathfinder')
const readline = require('readline')

// ================== НАСТРОЙКИ ==================
const SERVER_HOST = 'gameserverfix.mcmcmc.net'
const NICKNAME = 'last'
const PASSWORD = 'losted111'
const REGISTER_FIRST = false // true если акк новый
// =================================================

const bot = mineflayer.createBot({
  host: SERVER_HOST,
  username: NICKNAME,
  version: '1.16.5'
})

bot.loadPlugin(pathfinder)

// ================== ЗАПУСК ==================
console.log('=== Minecraft Bot - Камень-Ножницы-Бумага ===');
console.log('Консольные команды:');
console.log('  follow <ник> - начать следовать за игроком');
console.log('  stop - прекратить следование');
console.log('  sudo <cmd> - выполнить команду от имени бота');
console.log('  allow <ник> - добавить игрока в белый список');
console.log('  deny <ник> - удалить игрока из белого списка');
console.log('  list - показать белый список');
console.log('  clear - очистить белый список');
console.log('  help - показать справку');
console.log('');
console.log('Команды в чате (начинаются с ?):');
console.log('  ?камень, ?ножницы, ?бумага - игра камень-ножницы-бумага');
console.log('  ?следуй <ник> - следовать за игроком');
console.log('  ?стоп - остановить следование');
console.log('  ?помощь - показать справку');
console.log('');
console.log('⚠️ Команды в чате работают только для игроков из белого списка!');
console.log('');

// ================== ЛОГИ ==================
bot.on('message', (msg) => {
  const message = msg.toString()
  console.log('[CHAT]', message)
  
  // Простая проверка на команды в чате
  if (message.includes('» ?')) {
    // Извлекаем имя игрока и команду
    const parts = message.split('» ?')
    if (parts.length === 2) {
      const playerPart = parts[0]
      const command = '?' + parts[1].trim()
      
      // Улучшенное извлечение имени игрока
      // Ищем последнее слово перед », игнорируя все символы форматирования
      let username = playerPart
        .replace(/\[CHAT\]/, '') // Убираем [CHAT]
        .replace(/[ʟɢ] \|/, '')  // Убираем префикс сервера
        .replace(/\|.*?»/, '')   // Убираем все до »
        .replace(/[☾☽].*?[☾☽]/g, '') // Убираем ранги
        .replace(/[«»★♠❤]/g, '') // Убираем декоративные символы
        .replace(/✔/g, '')       // Убираем галочки
        .replace(/\s+/g, ' ')    // Убираем лишние пробелы
        .trim()
      
      // Берем последнее слово как имя игрока
      const words = username.split(' ')
      const player = words[words.length - 1]
      
      console.log(`[DEBUG] Очищенная строка: "${username}"`)
      console.log(`[DEBUG] Извлеченное имя: "${player}"`)
      
      if (player && player !== bot.username && player !== NICKNAME && player.length > 0) {
        console.log(`[COMMAND] ${player}: ${command}`)
        handleCommand(player, command)
      }
    }
  }
})

// Дополнительная обработка через событие chat
bot.on('chat', (username, message) => {
  console.log(`[CHAT EVENT] ${username}: ${message}`)
  
  // Игнорируем собственные сообщения
  if (username === bot.username || username === NICKNAME) return
  
  // Обрабатываем команды
  if (message.startsWith('?')) {
    console.log(`[COMMAND EVENT] ${username}: ${message}`)
    handleCommand(username, message)
  }
})

bot.on('error', (err) => console.log('[ERROR]', err))
bot.on('end', () => console.log('Бот отключился'))
// ==========================================

// ================== СИСТЕМА БЕЛОГО СПИСКА ==================
let allowedPlayers = new Set(); // Список разрешенных игроков

// ================== ИГРА КАМЕНЬ-НОЖНИЦЫ-БУМАГА ==================
let lastGameTime = 0;
const gameOptions = ['камень', 'ножницы', 'бумага'];

// Консоль для команд
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
})

rl.on('line', (line) => {
  const args = line.trim().split(' ')

  if (args[0] === 'follow' && args[1]) {
    startFollowing(args[1])
  } else if (args[0] === 'stop') {
    stopFollowing()
  } else if (args[0] === 'sudo') {
    const cmd = args.slice(1).join(' ')
    bot.chat(cmd)
    console.log(`💬 Выполнена команда: ${cmd}`)
  } else if (args[0] === 'allow' && args[1]) {
    // Добавить игрока в белый список
    const player = args[1];
    allowedPlayers.add(player);
    console.log(`✅ Игрок ${player} добавлен в белый список`);
    console.log(`📋 Текущий список: ${Array.from(allowedPlayers).join(', ')}`);
  } else if (args[0] === 'deny' && args[1]) {
    // Удалить игрока из белого списка
    const player = args[1];
    allowedPlayers.delete(player);
    console.log(`❌ Игрок ${player} удален из белого списка`);
    console.log(`📋 Текущий список: ${Array.from(allowedPlayers).join(', ')}`);
  } else if (args[0] === 'list') {
    // Показать текущий белый список
    console.log(`📋 Белый список игроков: ${Array.from(allowedPlayers).join(', ') || 'пуст'}`);
  } else if (args[0] === 'clear') {
    // Очистить белый список
    allowedPlayers.clear();
    console.log(`🗑️ Белый список очищен`);
  } else if (args[0] === 'help') {
    console.log('Консольные команды:');
    console.log('  follow <ник> - начать следовать за игроком');
    console.log('  stop - прекратить следование');
    console.log('  sudo <cmd> - выполнить команду от имени бота');
    console.log('  allow <ник> - добавить игрока в белый список');
    console.log('  deny <ник> - удалить игрока из белого списка');
    console.log('  list - показать белый список');
    console.log('  clear - очистить белый список');
    console.log('  help - показать эту справку');
  }
})

// ================== СПАВН ==================
bot.once('spawn', () => {
  console.log('✅ Бот зашёл на сервер')

  setTimeout(() => {
    if (REGISTER_FIRST) {
      bot.chat(`/register ${PASSWORD} ${PASSWORD}`)
      console.log('Отправил /register')
    }
    bot.chat(`/login ${PASSWORD}`)
    console.log('Отправил /login')

    // ждём пока кинет в лобби
    setTimeout(openCompassMenu, 8000)
  }, 10000)
})

// ================== МЕНЮ КОМПАСА ==================
function openCompassMenu() {
  const compass = bot.inventory.items().find(item => item.name.includes('compass'))
  if (!compass) {
    console.log('❌ Компас не найден!')
    return
  }

  console.log('🧭 Нашёл компас, пробую открыть меню...')

  bot.equip(compass, 'hand').then(() => {
    setTimeout(() => {
      bot.activateItem()
      console.log('➡️ Нажал ПКМ компасом')

      let opened = false

      bot.once('windowOpen', async (window) => {
        opened = true
        console.log('📂 Меню открылось:', window.title)

        setTimeout(async () => {
          try {
            await bot.clickWindow(31, 0, 0) // слот 31 = центр
            console.log('✅ Кликнул по слоту 31 (Выживание)')
          } catch (err) {
            console.log('❌ Ошибка клика:', err.message)
          }
        }, 1000)
      })

      setTimeout(() => {
        if (!opened) {
          console.log('⚠️ Меню не появилось, сервер мог прислать другой пакет')
        }
      }, 5000)
    }, 1000)
  })
}

// ================== СЛЕДОВАНИЕ ==================
let followTask = null

function startFollowing(playerName) {
  const target = bot.players[playerName]?.entity
  if (!target) {
    console.log(`❌ Игрок ${playerName} не найден`)
    return
  }

  const mcData = require('minecraft-data')(bot.version)
  const defaultMove = new Movements(bot, mcData)
  bot.pathfinder.setMovements(defaultMove)

  followTask = new GoalFollow(target, 1)
  bot.pathfinder.setGoal(followTask, true)
  console.log(`🚶 Начал следовать за ${playerName}`)
}

function stopFollowing() {
  bot.pathfinder.setGoal(null)
  followTask = null
  console.log('⛔ Следование остановлено')
}

// ================== ОБРАБОТКА КОМАНД ==================
function handleCommand(username, message) {
  const command = message.toLowerCase().trim();
  console.log(`[DEBUG] Обрабатываю команду от ${username}: ${command}`);
  
  // Проверяем, есть ли игрок в белом списке
  if (!allowedPlayers.has(username)) {
    console.log(`[DEBUG] Игрок ${username} не в белом списке, игнорирую команду`);
    bot.chat(`/msg ${username} Ты не в белом списке! Обратись к администратору.`);
    return;
  }
  
  switch (command) {
    case '?камень':
    case '?ножницы':
    case '?бумага':
      console.log(`[DEBUG] Игра камень-ножницы-бумага: ${username} выбрал ${command.substring(1)}`);
      handleRockPaperScissors(username, command.substring(1));
      break;
    case '?помощь':
      console.log(`[DEBUG] Показываю помощь для ${username}`);
      showHelp(username);
      break;
    default:
      if (command.startsWith('?следуй ')) {
        const target = command.substring(8).trim();
        console.log(`[DEBUG] Начинаю следовать за ${target} по запросу ${username}`);
        startFollowing(target);
        bot.chat(`/msg ${username} Следую за ${target}`);
      } else if (command === '?стоп') {
        console.log(`[DEBUG] Останавливаю следование по запросу ${username}`);
        stopFollowing();
        bot.chat(`/msg ${username} Остановил следование`);
      } else {
        console.log(`[DEBUG] Неизвестная команда от ${username}: ${command}`);
      }
      break;
  }
}

// ================== ИГРА КАМЕНЬ-НОЖНИЦЫ-БУМАГА ==================
function handleRockPaperScissors(username, playerChoice) {
  const now = Date.now();
  
  // Проверяем антиспам (минимум 2 секунды между играми)
  if (now - lastGameTime < 2000) {
    return;
  }
  
  lastGameTime = now;
  
  // Случайный выбор бота
  const botChoice = gameOptions[Math.floor(Math.random() * gameOptions.length)];
  
  // Определяем результат (понятные сообщения для личных сообщений)
  let result = '';
  if (playerChoice === botChoice) {
    result = `Ничья! Мы оба выбрали ${botChoice}`;
  } else if (
    (playerChoice === 'камень' && botChoice === 'ножницы') ||
    (playerChoice === 'ножницы' && botChoice === 'бумага') ||
    (playerChoice === 'бумага' && botChoice === 'камень')
  ) {
    result = `Ты победил! ${playerChoice} бьет ${botChoice}`;
  } else {
    result = `Я победил! ${botChoice} бьет ${playerChoice}`;
  }
  
  // Отправляем результат в личные сообщения
  setTimeout(() => {
    bot.chat(`/msg ${username} ${result}`);
  }, 1000);
}

// ================== ПОКАЗАТЬ ПОМОЩЬ ==================
function showHelp(username) {
  const helpMessage = `Доступные команды:
?камень - игра камень-ножницы-бумага
?ножницы - игра камень-ножницы-бумага
?бумага - игра камень-ножницы-бумага
?следуй <ник> - следовать за игроком
?стоп - остановить следование
?помощь - показать команды`;
  
  bot.chat(`/msg ${username} ${helpMessage}`);
}
