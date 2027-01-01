// Läuft im <head>, damit die Seite beim Laden nicht kurz hell aufblitzt.
// Standard ist dunkel, eine eigene Auswahl wird gemerkt.
{
    let theme = 'dark';
    try {
        const saved = localStorage.getItem('theme');
        if (saved === 'dark' || saved === 'light') theme = saved;
    } catch {
    }
    document.documentElement.dataset.theme = theme;
}
