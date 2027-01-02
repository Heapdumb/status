// Holt den Stand von der Teamseite und zeichnet ihn. Antwortet sie nicht, fragt der Browser die anderen Seiten selbst.
const API = 'https://team.heapdumb.de/api/status';
// Nur für den Fall, dass die Teamseite weg ist. Sonst kommt die Liste von dort
const FALLBACK = [
    {id: 'heapdumb', title: 'Homepage', titleEn: 'Homepage', link: 'https://heapdumb.de/'},
    {id: 'docs', title: 'Doku', titleEn: 'Docs', link: 'https://docs.heapdumb.de/'},
    {id: 'motd', title: 'MOTD-Designer', titleEn: 'MOTD designer', link: 'https://motd.heapdumb.de/'},
    {id: 'blog', title: 'Blog', titleEn: 'Blog', link: 'https://blog.heapdumb.de/'},
    {id: 'tools', title: 'Tools', titleEn: 'Tools', link: 'https://tools.heapdumb.de/'},
    {id: 'dev', title: 'Dev', titleEn: 'Dev', link: 'https://dev.heapdumb.de/'},
    {id: 'bot', title: 'Discord-Bot', titleEn: 'Discord bot', link: '', state: 'unknown'},
    {id: 'self', title: 'Teamseite', titleEn: 'Team website', link: '', state: 'down'},
];
const LONG = 60; // ab so vielen Minuten Ausfall ist ein Tag rot

let data = null, failed = ''; // failed: '' alles gut, 'team' Teamseite weg, 'offline' gar nichts erreichbar

// ---------- Kleine Helfer ----------
function el(tag, props = {}, ...children) {
    const e = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) value !== undefined && value !== false && e.setAttribute(key, value);
    e.append(...children.flat().filter(Boolean));
    return e;
}
const SIGNS = {ok: 'M5 12.5l4.5 4.5L19 7.5', down: 'M6.5 6.5l11 11M17.5 6.5l-11 11', slow: 'M12 5.5v8M12 18h.01', work: 'M12 7v5.5l3.5 2M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z', unknown: 'M6 12h.01M12 12h.01M18 12h.01'};
function sign(state) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    path.setAttribute('d', SIGNS[state]);
    svg.append(path);
    return svg;
}
const locale = () => lang === 'de' ? 'de-AT' : 'en-GB';
const text = (item, key = 'title') => say(item[key], item[key + 'En'] || item[key]);
const clock = at => new Date(at).toLocaleTimeString(locale(), {hour: '2-digit', minute: '2-digit'});
const day = at => new Date(at).toLocaleDateString(locale(), {day: 'numeric', month: 'long'});
const when = at => `${day(at)}, ${clock(at)}`;
function length(ms) {
    const minutes = Math.max(1, Math.round(ms / 60000)), hours = Math.floor(minutes / 60), days = Math.floor(hours / 24);
    const words = (n, de, des, en) => n ? `${n} ${n === 1 ? say(de, en) : say(des, en + 's')}` : '';
    return days ? [words(days, 'Tag', 'Tage', 'day'), words(hours % 24, 'Stunde', 'Stunden', 'hour')].filter(Boolean).join(' ')
        : [words(hours, 'Stunde', 'Stunden', 'hour'), words(minutes % 60, 'Minute', 'Minuten', 'minute')].filter(Boolean).join(' ');
}
const STATE = {ok: ['Läuft', 'Working'], slow: ['Eingeschränkt', 'Limited'], down: ['Ausgefallen', 'Down'], work: ['Wartung', 'Maintenance'], unknown: ['Keine Daten', 'No data']};
const stateName = state => say(...STATE[state]);

// ---------- Holen ----------
async function load() {
    try {
        const answer = await fetch(API, {cache: 'no-store', signal: AbortSignal.timeout(10000)});
        if (!answer.ok) throw new Error(answer.status);
        data = await answer.json();
        failed = '';
    } catch {
        // Ohne CORS sieht man nur, ob überhaupt etwas antwortet. Das reicht hier
        const services = await Promise.all(FALLBACK.map(async s => ({...s, state: s.state ?? await fetch(s.link, {mode: 'no-cors', cache: 'no-store', signal: AbortSignal.timeout(10000)}).then(() => 'ok', () => 'down')})));
        failed = services.some(s => s.state === 'ok') ? 'team' : 'offline';
        data = {now: Date.now(), services, notices: [], outages: []};
    }
    draw();
}

// ---------- Zeichnen ----------
function overall(services) {
    const all = state => services.filter(s => s.state === state).length;
    if (failed === 'offline' || !services.some(s => s.state !== 'unknown')) return ['unknown', say('Gerade keine Daten', 'No data right now')];
    if (all('down') === services.length) return ['down', say('Alles ist ausgefallen', 'Everything is down')];
    if (all('down')) {
        const down = services.filter(s => s.state === 'down');
        return ['down', down.length === 1 ? say(`${text(down[0])} ausgefallen`, `${text(down[0])} is down`) : say(`${down.length} Dienste ausgefallen`, `${down.length} services are down`)];
    }
    if (all('slow')) return ['slow', say('Es gibt Einschränkungen', 'Some things are limited')];
    if (all('work')) return ['work', say('Gerade ist Wartung', 'Maintenance in progress')];
    return ['ok', say('Alles läuft', 'Everything is working')];
}

function bars(service) {
    const count = service.days.length, caption = el('span'), measured = service.days.filter(d => d >= 0).length;
    const percent = service.uptime === null || service.uptime === undefined ? say('Noch nicht gemessen', 'Not measured yet')
        : `${service.uptime.toLocaleString(locale(), {maximumFractionDigits: 2})} % ${say('erreichbar', 'uptime')}`;
    caption.textContent = percent;
    const strip = el('div', {class: 'days', role: 'img', 'aria-label': `${percent}. ${say(`Gemessen an ${measured} ${measured === 1 ? 'Tag' : 'Tagen'}.`, `Measured on ${measured} ${measured === 1 ? 'day' : 'days'}.`)}`},
        service.days.map(minutes => el('i', {class: minutes < 0 ? '' : minutes === 0 ? 'd0' : minutes < LONG ? 'd1' : 'd2'})));
    // Mit der Maus oder dem Finger auf einem Tag steht darunter, was an dem Tag war
    const show = bar => {
        strip.querySelector('.on')?.classList.remove('on');
        const i = [...strip.children].indexOf(bar);
        if (i < 0) return caption.textContent = percent;
        bar.classList.add('on');
        const date = new Date(data.now);
        date.setDate(date.getDate() - (count - 1 - i));
        const minutes = service.days[i];
        caption.textContent = `${day(date)}: ${minutes < 0 ? say('nicht gemessen', 'not measured') : minutes ? say(`${length(minutes * 60000)} ausgefallen`, `down for ${length(minutes * 60000)}`) : say('kein Ausfall', 'no outage')}`;
    };
    strip.onpointermove = strip.onpointerdown = event => show(event.target.closest('i'));
    strip.onpointerleave = event => event.pointerType === 'mouse' && show(null);
    const visible = matchMedia('(max-width:700px)').matches ? Math.min(45, count) : count;
    return [strip, el('p', {class: 'under'}, el('span', {}, say(`vor ${visible} Tagen`, `${visible} days ago`)), caption, el('span', {}, say('heute', 'today')))];
}

const names = ids => ids.map(id => data.services.find(s => s.id === id)).filter(Boolean).map(s => text(s)).join(', ');
const KIND = {problem: ['Störung', 'Problem'], work: ['Wartung', 'Maintenance'], info: ['Hinweis', 'Note']};
function span(n) {
    if (n.phase === 'past') return `${when(n.from)}, ${say('dauerte', 'took')} ${length((n.ended || n.to) - n.from)}`;
    if (n.to) return day(n.from) === day(n.to) ? `${when(n.from)} ${say('bis', 'to')} ${clock(n.to)}` : `${when(n.from)} ${say('bis', 'to')} ${when(n.to)}`;
    return n.phase === 'planned' ? `${say('ab', 'from')} ${when(n.from)}` : `${say('seit', 'since')} ${when(n.from)}`;
}
function notice(n) {
    const past = n.phase === 'past', kind = n.phase === 'planned' && n.kind === 'work' ? say('Geplante Wartung', 'Planned maintenance') : say(...KIND[n.kind]);
    const updates = [...n.updates].reverse().map(u => el('li', {}, el('span', {class: 'small'}, when(u.at)), el('p', {}, text(u, 'text'))));
    return el('article', {class: past ? 'entry' : 'notice'},
        el('div', {class: 'line'}, el(past ? 'h3' : 'h2', {}, text(n)), el('span', {class: 'state ' + (past ? 'over' : n.kind)}, past ? say('Erledigt', 'Resolved') : kind)),
        el('p', {class: 'small'}, [names(n.services), span(n)].filter(Boolean).join(', ')),
        n.text && el('p', {class: 'text'}, text(n, 'text')),
        updates.length > 0 && el('ul', {class: 'updates'}, updates));
}
const outage = o => el('article', {class: 'entry'}, el('div', {class: 'line'}, el('h3', {}, say(`${names([o.service])} nicht erreichbar`, `${names([o.service])} could not be reached`)), el('span', {class: 'state over'}, say('Erledigt', 'Resolved'))),
    el('p', {class: 'small'}, `${when(o.from)}, ${say('dauerte', 'took')} ${length(o.to - o.from)}`));

function draw() {
    if (!data) return;
    const {services, notices, outages} = data, [state, title] = overall(services);
    $('sign').className = 'sign ' + state;
    $('sign').replaceChildren(sign(state));
    if ($('title').textContent !== title) $('title').textContent = title;
    document.title = `${title} | Heapdumb Status`;
    $('checked').textContent = failed === 'offline' ? say('Wir erreichen gerade keine einzige Seite. Vielleicht liegt es an deiner Internetverbindung.', 'We can\'t reach any of our pages. Maybe it is your internet connection.')
        : failed ? say('Die Teamseite antwortet nicht. Den Rest hat dein Browser gerade selbst geprüft.', 'The team website does not answer. Your browser just checked the rest itself.')
        : say(`Zuletzt geprüft um ${clock(data.now)}`, `Last checked at ${clock(data.now)}`);
    $('notices').replaceChildren(...notices.filter(n => n.phase === 'active').map(notice), ...notices.filter(n => n.phase === 'planned').sort((a, b) => a.from - b.from).map(notice));
    $('services').hidden = failed === 'offline' || !services.length;
    $('services').setAttribute('aria-label', say('Dienste', 'Services'));
    $('services').replaceChildren(...services.map(s => el('div', {class: 'service'},
        el('div', {class: 'line'}, el('h2', {}, s.link ? el('a', {href: s.link}, text(s)) : text(s)), el('span', {class: 'state ' + s.state}, s.state === 'down' && s.since ? `${stateName('down')} ${say('seit', 'since')} ${day(s.since) === day(data.now) ? clock(s.since) : when(s.since)}` : stateName(s.state))),
        s.days && bars(s))));
    const past = [...notices.filter(n => n.phase === 'past').map(n => [n.from, notice(n)]), ...outages.filter(o => o.to).map(o => [o.from, outage(o)])].sort((a, b) => b[0] - a[0]).map(([, node]) => node);
    $('past').hidden = Boolean(failed);
    $('history').replaceChildren(...past.length ? past : [el('p', {class: 'soft entry'}, say('Keine Störungen.', 'No problems.'))]);
}

onLanguage(draw);
matchMedia('(max-width:700px)').addEventListener('change', draw);
load();
// Jede Minute neu, aber nicht im Hintergrund
let last = Date.now();
const again = () => { if (!document.hidden && Date.now() - last > 55000) { last = Date.now(); load(); } };
setInterval(again, 10000);
document.addEventListener('visibilitychange', again);
