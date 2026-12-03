function invoke(action, version, params={}) {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.addEventListener('error', () => reject('failed to issue request'));
        xhr.addEventListener('load', () => {
            try {
                const response = JSON.parse(xhr.responseText);
                if (Object.getOwnPropertyNames(response).length != 2) {
                    throw 'response has an unexpected number of fields';
                }
                if (!response.hasOwnProperty('error')) {
                    throw 'response is missing required error field';
                }
                if (!response.hasOwnProperty('result')) {
                    throw 'response is missing required result field';
                }
                if (response.error) {
                    throw response.error;
                }
                resolve(response.result);
            } catch (e) {
                reject(e);
            }
        });

        xhr.open('POST', 'http://127.0.0.1:8765');
        xhr.send(JSON.stringify({action, version, params}));
    });
}

let notKanji = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l", "m",
    "n", "o", "p", "q", "r", "s", "t", "u", "v", "w", "x", "y", "z",
    "A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M",
    "N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z",
    ".", ",", "!", "?", ":", ";", "'", "\"", "(", ")", "[", "]", "{", "}", "-", "_", "+", "=", "/", "\\", "|", "<", ">", "@", "#", "$", "%", "^", "&", "*", "~", "`",
    "0", "1", "2", "3", "4", "5", "6", "7", "8", "9",
    "あ", "い", "う", "え", "お",
    "か", "き", "く", "け", "こ", "が", "ぎ", "ぐ", "げ", "ご",
    "さ", "し", "す", "せ", "そ", "ざ", "じ", "ず", "ぜ", "ぞ",
    "た", "ち", "つ", "て", "と", "だ", "ぢ", "づ", "で", "ど",
    "な", "に", "ぬ", "ね", "の",
    "は", "ひ", "ふ", "へ", "ほ", "ば", "び", "ぶ", "べ", "ぼ", "ぱ", "ぴ", "ぷ", "ぺ", "ぽ",
    "ま", "み", "む", "め", "も",
    "や", "ゆ", "よ",
    "ら", "り", "る", "れ", "ろ",
    "わ", "を", "ん", "っ", "ゃ", "ゅ", "ょ",
    "ア", "イ", "ウ", "エ", "オ",
    "カ", "キ", "ク", "ケ", "コ", "ガ", "ギ", "グ", "ゲ", "ゴ",
    "サ", "シ", "ス", "セ", "ソ", "ザ", "ジ", "ズ", "ゼ", "ゾ",
    "タ", "チ", "ツ", "テ", "ト", "ダ", "ヂ", "ヅ", "デ", "ド",
    "ナ", "ニ", "ヌ", "ネ", "ノ",
    "ハ", "ヒ", "フ", "ヘ", "ホ", "バ", "ビ", "ブ", "ベ", "ボ", "パ", "ピ", "プ", "ペ", "ポ",
    "マ", "ミ", "ム", "メ", "モ",
    "ヤ", "ユ", "ヨ",
    "ラ", "リ", "ル", "レ", "ロ",
    "ワ", "ヲ", "ン", "ッ", "ャ", "ュ", "ョ"
];

const kanji = [];

async function main() {
    console.log("Connected to Anki...");
    const result = await invoke('findCards', 6, {query: 'deck:current'});
    const result2 = await invoke('cardsInfo', 6, {cards: result, noteFields: ["Definitions", "Target Word"]});
    const cardInfo = result2.map(c => ({
        cardId: c.cardId,
        word: c.fields["Target Word"].value,
        definition: c.fields["Definitions"].value,
    }));
    // [[kanji, [word, definition], [word, definition]], [kanji, [word, definition]]]
    for (const card of cardInfo) {
        // Gets each character in a word
        for (const char of card["word"]) {
            // Checks if the character is a kanji character
            if (!notKanji.includes(char)) {
                let isInKanjiArray = false;
                // Checks if the kanji character is already in the kanji array
                for (const c of kanji) {
                    // If the kanji character is already in the kanji array, add the word and definition to the kanji array
                    if (char === c[0]) {
                        c.push([card["word"], card["definition"]]);
                        isInKanjiArray = true;
                        break;
                    }
                }
                // If the kanji character is not in the kanji array, add it to the kanji array with the word and definition
                if (!isInKanjiArray) {
                    kanji.push([char, [card["word"], card["definition"]]]);
                }
            }
        }
    }
    const totalKanji = document.getElementById("total-kanji");
    totalKanji.textContent = "Total Number of Unique Kanji: " + kanji.length;
    console.log(kanji);
}

function createDisplayKanjiWords(removeText) {
    console.log("testing");
    return kanji.slice(0, 10).map((k) => {
        const kanjiChar = k[0];
        return (
            <li>
                <h1>{kanjiChar}</h1>
                {getWordInfo(k, removeText)}
            </li>
        );
    });
}

function getWordInfo(kanjiInfo, removeText) {
    const word = kanjiInfo.slice(1);
    return word.map((w) => {
        const wordText = w[0];
        let definitionText = w[1];
        const removals = removeText.split(",").map((text) => text.trim()).filter(Boolean);
        definitionText = removals.reduce((text, part) => text.replaceAll(part, ""), definitionText);
        return (
            <div className="kanji-word">
                <h2 className="card-text">{wordText}</h2>
                <p className="card-text">{definitionText}</p>
            </div>
        )            
    });
}

async function connectToAnki() {
    const status = document.getElementById("anki-status");
    status.textContent = "Connecting to Anki…";
    try {
        await main();
        status.textContent = "Connected to Anki";
    } catch (err) {
        status.textContent = "Not connected to Anki";
        console.error("Failed to connect to Anki:", err);
    }
}

export { connectToAnki, notKanji, createDisplayKanjiWords };