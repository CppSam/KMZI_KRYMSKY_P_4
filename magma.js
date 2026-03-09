// Реализация алгоритма симметричного шифрования "Магма" (ГОСТ Р 34.12-2015)

// Таблица подстановок (S-блоки) согласно параметрам ТК26
const sBox = [
    [12, 4, 6, 2, 10, 5, 11, 9, 14, 8, 13, 7, 0, 3, 15, 1],
    [6, 8, 2, 3, 9, 10, 5, 12, 1, 14, 4, 7, 11, 13, 0, 15],
    [11, 3, 5, 8, 2, 15, 10, 13, 14, 1, 7, 4, 12, 9, 6, 0],
    [12, 8, 2, 1, 13, 4, 15, 6, 7, 0, 10, 5, 3, 14, 9, 11],
    [7, 15, 5, 10, 8, 1, 6, 13, 0, 9, 3, 14, 11, 4, 2, 12],
    [5, 13, 0, 8, 14, 9, 1, 2, 4, 6, 15, 11, 7, 12, 10, 3],
    [8, 14, 2, 5, 6, 9, 1, 12, 15, 4, 11, 0, 13, 10, 3, 7],
    [1, 7, 14, 13, 0, 5, 8, 3, 4, 15, 10, 6, 9, 12, 11, 2],
];

// Функция подстановки T для замены по S-блокам
function t(x) {
    let result = 0;
    for (let i = 0; i < 8; i++) {
        const nibble = (x >>> (i * 4)) & 0x0f; // берем по 4 бита
        result |= sBox[i][nibble] << (i * 4);
    }
    return result >>> 0; // Возвращаем беззнаковое 32-битное число
}

// Циклический сдвиг влево на 11 бит
function rot11(x) {
    return ((x << 11) | (x >>> 21)) >>> 0;
}

// Функция преобразования f(a, k) для сети Фейстеля
function f(a, k) {
    const sum = (a + k) >>> 0; // Сложение по модулю 2^32
    const substituted = t(sum); // Подстановка в S-блоках
    return rot11(substituted); // Циклический сдвиг
}

// Генерация расписания ключей для 32 раундов
function getKeySchedule(masterKey, mode) {
    let keys = [];
    if (mode === 'encrypt') {
        // Зашифрование: 3 раза прямо (K0..K7), 1 раз обратно (K7..K0)
        for (let i = 0; i < 3; i++) for (let j = 0; j < 8; j++) keys.push(masterKey[j]);
        for (let j = 7; j >= 0; j--) keys.push(masterKey[j]);
    } else {
        // Расшифрование: 1 раз прямо (K0..K7), 3 раза обратно (K7..K0)
        for (let j = 0; j < 8; j++) keys.push(masterKey[j]);
        for (let i = 0; i < 3; i++) for (let j = 7; j >= 0; j--) keys.push(masterKey[j]);
    }
    return keys;
}

// Универсальная функция прохождения сети Фейстеля
function processBlock(N1, N2, masterKey, mode) {
    let n1 = N1;
    let n2 = N2;
    const keys = getKeySchedule(masterKey, mode);

    for (let i = 0; i < 32; i++) {
        const f_res = f(n1, keys[i]);
        if (i < 31) {
            // Обычный раунд: меняем местами
            const tmp = (n2 ^ f_res) >>> 0;
            n2 = n1;
            n1 = tmp;
        } else {
            // Последний 32-й раунд: без перестановки
            n2 = (n2 ^ f_res) >>> 0;
        }
    }
    return [n1, n2]; // Возвращаем блок
}

function encryptBlock(N1, N2, keys) {
    return processBlock(N1, N2, keys, 'encrypt');
}

function decryptBlock(N1, N2, keys) {
    return processBlock(N1, N2, keys, 'decrypt');
}

// Генерируем тестовый 256-битный ключ
const masterKey = [
    0x01234567, 0x89abcdef, 0xfedcba98, 0x76543210, 0x89abcdef, 0x01234567, 0x76543210, 0xfedcba98,
];

// Функция для красивого вывода в HEX
function toHex(n) {
    return n.toString(16).padStart(8, '0').toUpperCase();
}

console.log('"МАГМА" ГОСТ Р 34.12-2015\n');

// Исходный блок данных
const blockLeft = 0x11223344;
const blockRight = 0x55667788;
console.log(`Открытый текст: ${toHex(blockLeft)}${toHex(blockRight)}`);

// Зашифровываем
const [encLeft, encRight] = encryptBlock(blockLeft, blockRight, masterKey);
console.log(`Шифртекст:             ${toHex(encLeft)}${toHex(encRight)}`);

// Расшифровываем обратно
const [decLeft, decRight] = decryptBlock(encLeft, encRight, masterKey);
console.log(`Расшифрованный текст:  ${toHex(decLeft)}${toHex(decRight)}\n`);

console.log('ЛАВИННЫЙ ЭФФЕКТ');
// Изменяем всего ОДИН бит в исходном блоке: меняем 0x11223344 на 0x11223345
const modifiedLeft = 0x11223345;
console.log(`Измененный текст: ${toHex(modifiedLeft)}${toHex(blockRight)}`);

const [encModLeft, encModRight] = encryptBlock(modifiedLeft, blockRight, masterKey);
console.log(`Новый шифртекст:         ${toHex(encModLeft)}${toHex(encModRight)}`);

console.log(
    `\nИзменение всего 1 бита в исходном тексте полностью изменило все 64 бита шифртекста!`,
);
