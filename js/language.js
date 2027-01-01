// Sprache und Darkmode, wie auf der Homepage. Die englischen Texte stehen im HTML, die deutschen hier.
const $ = id => document.getElementById(id);
const DE = {
    navProjects: 'Projekte', loading: 'Wird geprüft …', pastH: 'Die letzten 30 Tage', ask: 'Etwas geht nicht und steht nicht hier?', askLink: 'Sag uns im Discord Bescheid',
    missingH: 'Diese Seite gibt es nicht', missingP: 'Vielleicht steckt in der Adresse ein Tippfehler.', missingGo: 'Zur Status-Seite',
    imprint: 'Impressum', privacy: 'Datenschutz',
    foot: 'Heapdumb. Kein offizielles Minecraft-Produkt. Nicht von Mojang oder Microsoft genehmigt oder mit ihnen verbunden.',
};
let lang = 'en';
const listeners = [], onLanguage = run => { listeners.push(run); run(); };
const say = (de, en) => lang === 'de' ? de : en;
const remember = (key, value) => { try { localStorage.setItem(key, value); } catch { /* dann eben nur für jetzt */ } };
const recall = key => { try { return localStorage.getItem(key); } catch { return null; } };

const keyed = [...document.querySelectorAll('[data-k]')], EN = Object.fromEntries(keyed.map(e => [e.dataset.k, e.textContent]));
function setLang(next) {
    lang = document.documentElement.lang = next;
    for (const e of keyed) e.textContent = (lang === 'de' && DE[e.dataset.k]) || EN[e.dataset.k];
    for (const [id, page] of [['home', ''], ['projects', 'projects'], ['imprint', 'impressum'], ['privacy', 'datenschutz']]) $(id).href = `https://heapdumb.de/${page}?lang=${lang}`;
    $('lang').setAttribute('aria-checked', lang === 'en');
    listeners.forEach(run => run());
}
const asked = new URLSearchParams(location.search).get('lang'), known = l => l === 'de' || l === 'en';
$('lang').onclick = () => {
    setLang(lang === 'de' ? 'en' : 'de');
    if (asked) history.replaceState(null, '', location.pathname + location.hash);
    remember('lang', lang);
};

const isDark = () => document.documentElement.dataset.theme === 'dark';
const labelTheme = () => {
    $('theme').title = isDark() ? say('Heller Modus', 'Light mode') : say('Dunkler Modus', 'Dark mode');
    $('theme').setAttribute('aria-label', $('theme').title);
};
$('theme').onclick = () => {
    document.documentElement.dataset.theme = isDark() ? 'light' : 'dark';
    remember('theme', document.documentElement.dataset.theme);
    labelTheme();
};
onLanguage(labelTheme);
setLang([asked, recall('lang')].find(known) ?? 'en');
