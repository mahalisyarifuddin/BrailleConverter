// Japanese kana/romaji (tenji) and Chinese pinyin (Mainland Braille) verification.
// Run with: node tests/verify_ja_zh.node.js
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.resolve(__dirname, '../BrailleConverter.html'), 'utf8');
const scriptMatches = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
let scriptContent = scriptMatches.map(m => m[1]).join('\n');
scriptContent = scriptContent.replace(/class App \{[\s\S]*?window\.app = new App\(\);/s, '');

const sandbox = {
    document: { getElementById: () => ({}), documentElement: {}, querySelectorAll: () => [], addEventListener: () => {} },
    navigator: { language: 'en' },
    console: console,
    setTimeout: () => {}
};
sandbox.window = sandbox;
sandbox.matchMedia = () => ({ addEventListener: () => {}, matches: false });

const fn = new Function('sandbox', `
    with (sandbox) {
        ${scriptContent}
        return { textToBraille, brailleToText };
    }
`);
const { textToBraille, brailleToText } = fn(sandbox);

const T = (text, script) => textToBraille(text, script).map(c => c.braille).join('');
const R = (braille, script) => brailleToText(braille, script);

let failures = 0;
function check(name, actual, expected) {
    if (actual === expected) {
        console.log(`✅ ${name}`);
    } else {
        failures++;
        console.error(`❌ ${name}\n   expected: ${JSON.stringify(expected)}\n   actual:   ${JSON.stringify(actual)}`);
    }
}

// --- Japanese tenji: basic kana rows ---
check('ja vowels あいうえお', T('あいうえお', 'ja'), '⠁⠃⠉⠋⠊');
check('ja k-row かきくけこ', T('かきくけこ', 'ja'), '⠡⠣⠩⠫⠪');
check('ja s-row さしすせそ', T('さしすせそ', 'ja'), '⠱⠳⠹⠻⠺');
check('ja t-row たちつてと', T('たちつてと', 'ja'), '⠕⠗⠝⠟⠞');
check('ja n-row なにぬねの', T('なにぬねの', 'ja'), '⠅⠇⠍⠏⠎');
check('ja h-row はひふへほ', T('はひふへほ', 'ja'), '⠥⠧⠭⠯⠮');
check('ja m-row + ん', T('まみむめもん', 'ja'), '⠵⠷⠽⠿⠾⠴');
check('ja y-row やゆよ', T('やゆよ', 'ja'), '⠌⠬⠜');
check('ja r-row らりるれろ', T('らりるれろ', 'ja'), '⠑⠓⠙⠛⠚');
check('ja w-row わを', T('わを', 'ja'), '⠄⠔');

// --- Japanese tenji: dakuten / handakuten / sokuon / yōon ---
check('ja voiced がくせい', T('がくせい', 'ja'), '⠐⠡⠩⠻⠃');
check('ja sokuon きって', T('きって', 'ja'), '⠣⠂⠟');
check('ja handakuten ぱぴぷぺぽ', T('ぱぴぷぺぽ', 'ja'), '⠠⠥⠠⠧⠠⠭⠠⠯⠠⠮');
check('ja yōon きゃきゅきょ', T('きゃきゅきょ', 'ja'), '⠈⠡⠈⠩⠈⠪');
check('ja voiced yōon じゃじゅじょ', T('じゃじゅじょ', 'ja'), '⠘⠱⠘⠹⠘⠺');
check('ja punctuation 。、', T('。、', 'ja'), '⠲⠰');
check('ja katakana = hiragana', T('トウキョウ', 'ja'), T('とうきょう', 'ja'));

// --- Japanese romaji input ---
check('ja romaji toukyou', T('toukyou', 'ja'), '⠞⠒⠈⠪⠒'); // とーきょー
check('ja romaji tōkyō (macron)', T('tōkyō', 'ja'), '⠞⠒⠈⠪⠒');
check('ja romaji gakkou (geminate + long ō)', T('gakkou', 'ja'), '⠐⠡⠂⠪⠒');
check('ja romaji sensei (long ē)', T('sensei', 'ja'), '⠻⠴⠻⠒');
check("ja romaji kan'i (syllabic n before vowel)", T("kan'i", 'ja'), '⠡⠴⠃');
check('ja romaji san (word-final n = ん)', T('san', 'ja'), '⠱⠴');
check('ja romaji hon (word-final n = ん)', T('hon', 'ja'), '⠮⠴');
check('ja romaji tesuto ichi ni san', T('tesuto ichi ni san', 'ja'), '⠟⠹⠞⠀⠃⠗⠀⠇⠀⠱⠴');
check('ja romaji = kana input (てすと いち に さん)', T('tesuto ichi ni san', 'ja'), T('てすと いち に さん', 'ja'));

// --- Japanese reverse ---
check('ja reverse がくせい', R(T('がくせい', 'ja'), 'ja'), 'がくせい');
check('ja reverse handakuten (⠠ is not a capital sign here)', R(T('ぱぴぷぺぽ', 'ja'), 'ja'), 'ぱぴぷぺぽ');
check('ja reverse yōon', R(T('きゃきゅきょ', 'ja'), 'ja'), 'きゃきゅきょ');
check('ja reverse とうきょう', R(T('とうきょう', 'ja'), 'ja'), 'とうきょう');
check('ja numbers still decode', R(T('123', 'ja'), 'ja'), '123');

// --- Chinese pinyin: initials, finals, tones ---
check('zh nǐ hǎo (tone marks)', T('nǐ hǎo', 'zh'), '⠝⠊⠄⠀⠓⠖⠄');
check('zh ni3 hao3 (tone numbers = tone marks)', T('ni3 hao3', 'zh'), '⠝⠊⠄⠀⠓⠖⠄');
check('zh bei jing (j uses the g cell)', T('bei jing', 'zh'), '⠃⠮⠀⠛⠡');
check('zh xie xie (x uses the h cell)', T('xie xie', 'zh'), '⠓⠑⠀⠓⠑');
check('zh zhong guo', T('zhong guo', 'zh'), '⠌⠲⠀⠛⠕');
check('zh mā má mǎ mà (four tones, separate cells)', T('mā má mǎ mà', 'zh'), '⠍⠔⠁⠀⠍⠔⠂⠀⠍⠔⠄⠀⠍⠔⠆');
check('zh si4 (apical i omitted)', T('si4', 'zh'), '⠎⠆');
check('zh de (final e omitted)', T('de', 'zh'), '⠙');
check('zh deng1 (eng final ⠼)', T('deng1', 'zh'), '⠙⠼⠁');
check('zh wu / yu (zero-initial finals)', T('wu', 'zh') + T('yu', 'zh'), '⠥⠬');
check('zh lv4 (v = ü)', T('lv4', 'zh'), '⠇⠬⠆');
check('zh nihao (run-together toneless)', T('nihao', 'zh'), '⠝⠊⠓⠖');
check("zh xī'ān (apostrophe = syllable boundary)", T("xī'ān", 'zh'), '⠓⠊⠁⠧⠁');
check('zh punctuation ，。', T('，。', 'zh'), '⠐⠀⠐⠆');

// --- Chinese reverse ---
check('zh reverse nǐ hǎo', R(T('nǐ hǎo', 'zh'), 'zh'), 'nǐ hǎo');
check('zh reverse sì (from si4)', R(T('si4', 'zh'), 'zh'), 'sì');
check('zh reverse dēng (⠼ is a final here, not a number sign)', R(T('deng1', 'zh'), 'zh'), 'dēng');
check('zh reverse nihao', R(T('nihao', 'zh'), 'zh'), 'nihao');
check('zh reverse zhong guo', R(T('zhong guo', 'zh'), 'zh'), 'zhong guo');

if (failures) {
    console.error(`\n${failures} test(s) failed`);
    process.exit(1);
}
console.log('\n✅ All Japanese/Chinese checks passed');
